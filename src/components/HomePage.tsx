import {WalletGlow} from './WalletGlow'
import {Showcase} from './Showcase'
import {Brief} from './Pulse'
import { useMemo, useState } from 'react'

import type { GiftCard, Language, View } from '../types'
import type { Translate } from '../lib/i18n'
import { currencySymbol, daysUntil, expiryLabel, money } from '../lib/cards'
import { nextToSpend, type Totals } from '../lib/insights'
import { buildIndex, searchCards } from '../lib/search'
import { Crate, Crato } from './Crato'
import { CATEGORY_COVERS } from './VoucherCover'
import type { Band } from '../lib/categories'
import type { Category } from '../types'
import { WeekStrip } from './WeekStrip'
import { NextTicket } from './NextTicket'
import { VoucherTicket } from './VoucherTicket'
import { BrandLogo } from './BrandLogo'
import { CountUp } from './Charts'
import { ArrowIcon, PasteIcon, PlusIcon, ScanIcon, VaultIcon } from './Icons'

type Props = {
  recent: string[]
  cards: GiftCard[]
  totals: Totals
  t: Translate
  lang: Language
  loading: boolean
  pendingReview: number
  batchPulse: number
  onImport: () => void
  onPaste: () => void
  onContinue: () => void
  onAdd: () => void
  onScan: () => void
  onOpenCard: (id: string) => void
  onCopy: (card: GiftCard) => void
  onCopyPin: (card: GiftCard) => void
  onSearchFilters: (text:string)=>void
  onGoShelf: (view?: View, query?: string) => void
  bands: Band[]
  onGoBand: (key: Category) => void
  onGoInsights: () => void
  onLoadDemo: () => void
}

function greeting(t: Translate): string {
  const hour = new Date().getHours()
  if (hour < 12) return t('home.greeting.morning')
  if (hour < 17) return t('home.greeting.afternoon')
  return t('home.greeting.evening')
}

/**
 * The counter screen. In the first phone screen: what is usable, the one
 * voucher to spend next with its cover and its date, and the two ways to add
 * more. Reporting sits below, and the numbers themselves live in Insights.
 */
export function HomePage({
  recent, cards,
  totals,
  t,
  lang,
  loading,
  pendingReview,
  batchPulse,
  onImport,
  onPaste,
  onContinue,
  onAdd,
  onScan,
  onOpenCard,
  onCopy,
  onCopyPin,
  onGoShelf,
  onSearchFilters,
  onGoInsights,
  onLoadDemo,
  bands,
  onGoBand,
}: Props) {
  const [band,setBand]=useState<Category|null>(null)
  const current=bands.find(b=>b.key===band)
  const [slide,setSlide]=useState(0)
  const [query, setQuery] = useState('')
  const [activeHit, setActiveHit] = useState(0)
  const index = useMemo(() => buildIndex(cards), [cards])
  const trimmed = query.trim()
  const searching = trimmed.length > 0
  // Live results under the field: the dashboard's "use next" card is about a
  // different voucher, so it steps aside while a search is running.
  const hits = useMemo(() => {
    if (!trimmed) return [] as GiftCard[]
    const byId = new Map(cards.map((card) => [card.id, card]))
    return searchCards(index, trimmed, 30)
      .map((hit) => byId.get(hit.id))
      .filter((card): card is GiftCard => Boolean(card))
  }, [cards, index, trimmed])
  const visibleHits = hits.slice(0, 3)
  const next = useMemo(() => nextToSpend(cards), [cards])
  // A concrete reason for the next voucher, not a generic "soonest expiry":
  // "Expires tomorrow" is what makes a person act.
  const nextReason = useMemo(() => {
    if (!next) return ''
    const days = daysUntil(next.expiry)
    if (!Number.isFinite(days)) return expiryLabel(next)
    if (days < 0) return t('next.lapsed')
    if (days === 0) return t('pane.expiresToday')
    if (days === 1) return t('next.tomorrow')
    return `${days} ${t('pane.daysLeft')}`
  }, [next, t])
  const stillToUse = useMemo(
    () =>
      cards
        .filter(
          (card) =>
            card.status === 'active' &&
            card.value > 0 &&
            daysUntil(card.expiry) >= 0 &&
            card.id !== next?.id,
        )
        .sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry))
        .slice(0, 3),
    [cards, next],
  )

  if (loading) {
    return (
      <section className="page page--home" aria-busy="true">
        <div className="vault-opening" role="status"><img src="/crato-192.png" alt="" width="72" height="72"/>{lang==='hi'?'आपका वॉलेट खुल रहा है…':'Opening your crate…'}</div>
      </section>
    )
  }

  return (
    <section className="page page--home">
      <Showcase cards={cards} value={totals.outstanding} hi={lang==='hi'} index={slide} select={setSlide} open={onOpenCard}
        go={onGoShelf} add={onAdd} searching={searching} search={
        <div className="counter__find">
          <form
            className="home-search counter__search wallet-glow"
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              if (!searching) return
              const target = visibleHits[activeHit]
              if (target) {
                setQuery('')
                onOpenCard(target.id)
                return
              }
              onGoShelf('all', trimmed)
            }}
          >
            <WalletGlow filter={()=>onSearchFilters(trimmed)} label={lang==="hi"?"फ़िल्टर":"Filter vouchers"}/>
            <label className="sr-only" htmlFor="home-search">
              {t('shelf.search')}
            </label>
            <input
              id="home-search"
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActiveHit(0)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setQuery('')
                  return
                }
                if (!searching) return
                if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  setActiveHit((i) => Math.min(i + 1, Math.max(visibleHits.length - 1, 0)))
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault()
                  setActiveHit((i) => Math.max(i - 1, 0))
                }
              }}
              placeholder={t('home.searchPlaceholder')}
              enterKeyHint="search"
              aria-label={t('shelf.search')}
            />
            {searching && (
              <button
                type="button"
                className="home-search__clear"
                onClick={() => setQuery('')}
                aria-label={t('home.searchClear')}
                title={t('home.searchClear')}
              >
                <span aria-hidden="true">×</span>
              </button>
            )}
          </form>
        </div>
        }/>
      {!searching && bands.length>0 && <div className="quick-bands" aria-label={t('shelf.bands')}>
        {([null,...bands] as (Band|null)[]).map(b=>
          <button key={b?.key??'All'} aria-pressed={current?.key===b?.key} data-kind={b?.key??'All'}
            onClick={e=>{
              const el=e.currentTarget
              const prev=el.parentElement?.querySelector<HTMLElement>('[aria-pressed=true]')
              if(typeof el.animate==='function'&&'pseudoElement' in KeyframeEffect.prototype&&prev&&prev!==el&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&document.documentElement.dataset.motion!=='reduced'){
                const delta=prev.offsetLeft-el.offsetLeft
                el.animate([{transform:'translateX('+delta+'px)'},{transform:'translateX(0)'}],
                  {duration:260,easing:'cubic-bezier(.2,.8,.2,1)',pseudoElement:'::after'})
              }
              setBand(b?.key??null)
              el.scrollIntoView({block:'nearest',inline:'nearest'})
            }}>
            <span><img alt="" src={!b?'/props/dollars.webp':b.key==='Food'?'/props/noodles.webp':b.key==='Shopping'?'/props/bags.webp':b.key==='Groceries'?'/props/greens.webp':CATEGORY_COVERS[b.key].src}/></span>
            {b?t(b.labelKey):lang==='hi'?'सभी':'All'}
          </button>)}
      </div>}
      {!searching&&cards.length>0&&<nav className="dash-links" aria-label={lang==='hi'?'वाउचर':'Voucher shortcuts'}>
        <button onClick={()=>onGoShelf('all','')}>{lang==='hi'?'सभी':'All vouchers'}</button>
        <button onClick={()=>onGoShelf('soon','')}>{lang==='hi'?'जल्द खत्म':'Expiring soon'}</button>
        <button onClick={()=>onSearchFilters('')}>{lang==='hi'?'फ़िल्टर':'Filters'} ▾</button>
      </nav>}
      {current&&!searching?<section className="band-list">
        <button className="panel__head" onClick={()=>onGoBand(current.key)}><strong>{t(current.labelKey)}</strong><span>{money(current.balance)} ›</span></button>
        {current.folders.flatMap(f=>f.cards).map(c=><button key={c.id} onClick={()=>onOpenCard(c.id)}>
          <BrandLogo brand={c.brand} size={36}/><strong>{c.brand}</strong><span>{c.status==='used'?t('card.used'):daysUntil(c.expiry)<0?t('card.badgeExpired'):money(c.value)}</span><ArrowIcon size={16}/>
        </button>)}
      </section>:<>
      <section className="counter lit"  hidden={searching} data-cat="shopping" aria-labelledby="counter-balance">
        <div className="counter__top">
          <div className="counter__balance">
            <p className="salute">{greeting(t)}</p>
            <h2 className="counter__label" id="counter-balance">
              {t('home.usable')}
            </h2>
            <p className="counter__value">
              <span className="counter__currency" aria-hidden="true">
                {currencySymbol()}
              </span>
              <CountUp value={totals.outstanding} />
            </p>
            <p className="counter__meta">
              {totals.liveCards} {totals.liveCards === 1 ? t('home.liveCard') : t('home.liveCards')}
              {totals.wasted > 0 && (
                <>
                  <span className="counter__sep">·</span>
                  {money(totals.wasted)} {t('home.alreadyLapsed')}
                </>
              )}
            </p>
          </div>
          <span className="counter__crate">
            {batchPulse>0 && <img key={batchPulse} className="added-spark" src="/props/crate.webp" alt=""/>}
            <Crate
              size="md"
              plate="CARD CRATE"
              face={<Crato chrome="bare" gaze={slide===2 ? .55 : slide===1 ? -.55 : undefined} gazeY={slide===0 ? undefined : -.45} label={t('home.usable')} />}
              className={batchPulse > 0 ? 'crate--pulse' : undefined}
            />
          </span>
        </div>

        {!searching && <Brief cards={cards} open={onOpenCard} q="" hi={lang==='hi'}/>}
        <div className="counter__acts">
          <button type="button" className="btn btn--primary counter__paste" onClick={onImport}>
            <VaultIcon size={19} /> {t('home.import')}
          </button>
          <div className="counter__row">
            <button type="button" className="btn counter__scan" onClick={onScan}>
              <ScanIcon size={18} /> {t('home.screenshot')}
            </button>
            <button type="button" className="btn counter__scan" onClick={onPaste}>
              <PasteIcon size={18} /> {t('home.pasteText')}
            </button>
          </div>
          {pendingReview > 0 && (
            <button type="button" className="counter__review" onClick={onContinue}>
              <span className="counter__reviewText">{t('home.continueReview')}</span>
              <span className="counter__count">{pendingReview}</span>
            </button>
          )}
        </div>

      </section>

      {searching && (
        <section className="hsearch" id="home-search-results" aria-label={t('home.searchResults')}>
          <Brief cards={cards} open={onOpenCard} q={trimmed} hi={lang==='hi'}/>
          <div className="hsearch__head">
            <p className="hsearch__title">
              {hits.length > 0 ? t('home.searchResults') : t('home.searchNoMatch')}
            </p>
            <p className="hsearch__count" aria-live="polite">
              {`${hits.length} ${t('home.searchCount')}`}
            </p>
          </div>
          {visibleHits.length > 0 ? (
            <ul className="hsearch__list">
              {visibleHits.map((card, i) => (
                <li key={card.id}>
                  <button
                    type="button"
                    className={`hsearch__hit${i === activeHit ? ' is-active' : ''}`}
                    onClick={() => {
                      setQuery('')
                      onOpenCard(card.id)
                    }}
                  >
                    <BrandLogo brand={card.brand} size={38} />
                    <span className="hsearch__hitMain">
                      <span className="hsearch__hitName">{card.brand}</span>
                      <span className="hsearch__hitMeta">
                        {money(card.value)} · {expiryLabel(card)}
                      </span>
                    </span>
                    <ArrowIcon size={16} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="hsearch__empty">
              <p className="hsearch__emptyTitle">
                “{trimmed}” — {t('home.searchNoMatch')}
              </p>
              <button type="button" className="linkbtn" onClick={() => setQuery('')}>
                {t('home.searchClearShort')}
              </button>
            </div>
          )}
          {hits.length > 0 && (
            <button
              type="button"
              className="hsearch__all"
              onClick={() => {
                setQuery('')
                onGoShelf('all', trimmed)
              }}
            >
              {t('home.searchSeeAll')} ({hits.length}) <ArrowIcon size={14} />
            </button>
          )}
          <p className="hsearch__hint">{t('home.searchHint')}</p>
        </section>
      )}

      {!searching && recent.some(id=>cards.some(c=>c.id===id)) && <div className="recent-strip">
        <b>{lang==='hi'?'हाल में देखे':'Recent'}</b>
        {recent.map(id=>{const c=cards.find(x=>x.id===id);return c?<button key={id} onClick={()=>onOpenCard(id)}><BrandLogo brand={c.brand} size={22}/>{c.brand}</button>:null})}
      </div>}
      <section className="next-up" aria-labelledby="next-up-title" hidden={searching}>
        <div className="next-up__head">
          <h2 className="next-up__title" id="next-up-title">
            {t('home.nextUp')}
          </h2>
        </div>
        {next ? (
          <NextTicket
            card={next}
            t={t}
            due={nextReason}
            onReveal={() => onOpenCard(next.id)}
          />
        ) : (
          <article className="next-up__empty">
            <span className="next-up__emptyArt" aria-hidden="true"><img src="/props/crate.webp" alt=""/>
              <Crato size="sm" expression="empty" chrome="bare" decorative className="next-up__emptyFace" />
            </span>
            <div>
              {cards.length === 0 ? (
                <>
                  <p className="next-up__emptyTitle">{t('home.empty')}</p>
                  <p className="next-up__emptyBody">{t('home.emptyBody')}</p>
                  <div className="next-up__emptyActions">
                    <button type="button" className="btn btn--primary" onClick={onAdd}>
                      <PlusIcon size={18} /> {t('home.addFirst')}
                    </button>

                    <button type="button" className="linkbtn" onClick={onLoadDemo}>
                      {t('home.loadDemo')}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="next-up__emptyTitle">{t('home.noneUsable')}</p>
                  <p className="next-up__emptyBody">{t('home.noneUsableBody')}</p>
                  <div className="next-up__emptyActions">
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => onGoShelf('all')}
                    >
                      <VaultIcon size={18} /> {t('home.viewSaved')}
                    </button>
                  </div>
                </>
              )}
            </div>
          </article>
        )}
      </section>

      <div className="panel">
        <div className="panel__head">
          <h2 className="panel__title">{t('home.week')}</h2>
          <button type="button" className="link" onClick={() => onGoShelf('soon')}>
            {t('home.seeAll')} <ArrowIcon size={14} />
          </button>
        </div>
        <WeekStrip
          cards={cards}
          t={t}
          lang={lang}
          onOpenDay={(_, cardId) => (cardId ? onOpenCard(cardId) : onGoShelf('soon'))}
        />
      </div>

      {stillToUse.length > 0 && (
        <section className="home__recent" aria-labelledby="still-title">
          <div className="panel__head">
            <h2 className="panel__title" id="still-title">
              {t('home.stillToUse')}
            </h2>
            <button type="button" className="link" onClick={() => onGoShelf('all')}>
              {t('home.wholeShelf')} <ArrowIcon size={14} />
            </button>
          </div>
          <div className="home__covers">
            {stillToUse.map((card, index) => (
              <VoucherTicket
                key={card.id}
                card={card}
                index={index}
                variant="compact"
                t={t}
                onOpen={() => onOpenCard(card.id)}
                onCopy={() => onCopy(card)}
                onCopyPin={() => onCopyPin(card)}
              />
            ))}
          </div>
        </section>
      )}

      <button type="button" className="home__toInsights" onClick={onGoInsights}>
        <VaultIcon size={16} />
        <span>{t('home.movedToInsights')}</span>
        <ArrowIcon size={14} />
      </button>
      </>}
    </section>
  )
}
