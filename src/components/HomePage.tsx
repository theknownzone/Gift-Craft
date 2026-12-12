import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import type { GiftCard, Language, View } from '../types'
import type { Translate } from '../lib/i18n'
import { daysUntil, expiryLabel, money } from '../lib/cards'
import { nextToSpend, type Totals } from '../lib/insights'
import { buildIndex, searchCards } from '../lib/search'
import { recentActivity } from '../lib/activity'
import { vaultHealth } from '../lib/health'
import { CrateScene, PouchScene } from './Doodles'
import type { CrateState } from './Doodles'
import { Gift3D, HomeHeadProps } from './Props3D'
import { ReceiptCard } from './ReceiptCard'
import { CategoryArt } from './CategoryArt'
import type { Band } from '../lib/categories'
import type { Category } from '../types'
import { WeekStrip } from './WeekStrip'
import { ActivityFeed } from './ActivityFeed'
import { VaultHealthStrip } from './VaultHealth'
import { NextTicket } from './NextTicket'
import { CardTile } from './CardTile'
import { BrandLogo } from './BrandLogo'
import { CountUp } from './Charts'
import { ArrowIcon, PasteIcon, PlusIcon, ScanIcon, SearchIcon, VaultIcon } from './Icons'

type Props = {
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
  cards,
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
  onGoInsights,
  onLoadDemo,
  bands,
  onGoBand,
}: Props) {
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
    if (days < 0) return t('next.lapsed')
    if (days === 0) return t('pane.expiresToday')
    if (days === 1) return t('next.tomorrow')
    return `${days} ${t('pane.daysLeft')}`
  }, [next, t])
  const health = useMemo(() => vaultHealth(cards), [cards])
  const activity = useMemo(() => recentActivity(cards, 5), [cards])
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

  // The mascot wears the wallet's own mood: a fresh import cheers, a voucher
  // about to lapse worries, an empty wallet is drawn empty and a spent-out one
  // carries the stamp.
  const crateState: CrateState = useMemo(() => {
    if (batchPulse > 0) return 'cheer'
    if (cards.length === 0) return 'empty'
    const live = cards.filter(
      (card) => card.status === 'active' && card.value > 0 && daysUntil(card.expiry) >= 0,
    )
    if (live.length === 0) return 'done'
    if (live.some((card) => daysUntil(card.expiry) <= 3)) return 'worried'
    return 'open'
  }, [cards, batchPulse])

  if (loading) {
    return (
      <section className="page page--home" aria-busy="true">
        <div className="skeleton skeleton--hero" />
        <div className="skeleton skeleton--stat" />
        <div className="skeleton skeleton--cover" />
      </section>
    )
  }

  return (
    <section className="page page--home">
      <header className="home-head">
        <div className="home-head__text">
          <p className="eyebrow">
            {new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
          <h1 className="home__greeting">
            {greeting(t)}
            <span className="home__dot">.</span>
          </h1>
        </div>
        <span className="home-head__art" aria-hidden="true">
          <HomeHeadProps className="home-head__props" />
        </span>
      </header>

      <section className="counter lit" data-cat="shopping" aria-labelledby="counter-balance">
        <div className="counter__top">
          <div className="counter__balance">
            <h2 className="counter__label" id="counter-balance">
              {t('home.usable')}
            </h2>
            <p className="counter__value">
              <span className="counter__currency" aria-hidden="true">
                ₹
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
          <span className="counter__crate" aria-hidden="true">
            <CrateScene
              state={crateState}
              className={batchPulse > 0 ? 'crate--pulse' : undefined}
            />
          </span>
        </div>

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

        <div className="counter__find">
          <form
            className="home-search counter__search"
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
            <SearchIcon size={18} />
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
      </section>

      {searching && (
        <section className="hsearch" id="home-search-results" aria-label={t('home.searchResults')}>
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

      <section className="next-up" aria-labelledby="next-up-title" hidden={searching}>
        <div className="next-up__head">
          <h2 className="next-up__title" id="next-up-title">
            {t('home.nextUp')}
          </h2>
          <button type="button" className="link" onClick={() => onGoShelf('soon')}>
            {t('home.seeAll')} <ArrowIcon size={14} />
          </button>
        </div>
        <p className="next-up__why">
          {next && nextReason ? (
            <>
              <span className="next-up__reason">{nextReason}</span>
              <span>{t('home.nextUpWhy')}</span>
            </>
          ) : (
            t('home.nextUpWhy')
          )}
        </p>
        {next ? (
          <NextTicket
            card={next}
            t={t}
            due={nextReason}
            onReveal={() => onOpenCard(next.id)}
          />
        ) : (
          <article className="next-up__empty">
            <span className="next-up__emptyArt" aria-hidden="true">
              <PouchScene state="empty" />
              <Gift3D className="next-up__emptyGift" />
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
                    <button type="button" className="btn" onClick={onImport}>
                      {t('home.import')}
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

      {bands.length > 0 && (
        <section className="home__bands" aria-labelledby="home-bands-title">
          <div className="panel__head">
            <h2 className="panel__title" id="home-bands-title">
              {t('shelf.bands')}
            </h2>
            <button type="button" className="link" onClick={() => onGoShelf('all')}>
              {t('home.wholeShelf')} <ArrowIcon size={14} />
            </button>
          </div>
          <div
            className="home__bandRow"
            style={{ '--band-cols': Math.min(6, Math.max(2, bands.length)) } as CSSProperties}
          >
            {bands.slice(0, 6).map((band) => (
              <button
                key={band.key}
                type="button"
                className="homeband"
                onClick={() => onGoBand(band.key)}
                style={{ '--band': band.accent, '--band-ink': band.onAccent } as CSSProperties}
              >
                <span className="homeband__art" aria-hidden="true">
                  <CategoryArt icon={band.icon} accent={band.accent} size={48} />
                </span>
                <span className="homeband__name">{t(band.labelKey)}</span>
                <span className="homeband__money">{money(band.balance)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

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
              <CardTile
                key={card.id}
                card={card}
                index={index}
                t={t}
                onOpen={() => onOpenCard(card.id)}
                onCopy={() => onCopy(card)}
                onCopyPin={() => onCopyPin(card)}
              />
            ))}
          </div>
        </section>
      )}

      <section className="home__grid">
        <div className="home__col">
          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__title">{t('home.activity')}</h2>
              <button
                type="button"
                className="link"
                onClick={onGoInsights}
                aria-label={t('home.activityReport')}
              >
                {t('insights.eyebrow')} <ArrowIcon size={14} />
              </button>
            </div>
            <ActivityFeed items={activity} t={t} />
          </div>
        </div>

        <aside className="home__aside">
          {cards.length > 0 && (
            <VaultHealthStrip health={health} loading={false} onReview={() => onGoShelf('soon')} t={t} />
          )}
        </aside>
      </section>

      <ReceiptCard totals={totals} next={next} t={t} />
    </section>
  )
}
