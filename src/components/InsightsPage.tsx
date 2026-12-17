import {Calendar} from './Pulse'
import { useMemo } from 'react'
import type { GiftCard } from '../types'
import type { Translate } from '../lib/i18n'
import { currencySymbol, categoryColor, money } from '../lib/cards'
import { DoodleScene } from './Doodles'
import { BrandLogo } from './BrandLogo'
import {
  categoryBreakdown,
  topBrands,
  totals as computeTotals,
  monthlySeries,
  type Totals,
} from '../lib/insights'
import { CategoryDonut, CountUp, MonthlyBars, Ring } from './Charts'
import { ActivityFeed } from './ActivityFeed'
import { VaultHealthStrip } from './VaultHealth'
import { recentActivity } from '../lib/activity'
import { vaultHealth } from '../lib/health'

type Props = {
  onExpired:()=>void
  cards: GiftCard[]
  t: Translate
  loading: boolean
  onOpenShelf: () => void
  onOpenPlan: () => void
}

/** Four numbers, two charts and the counter that says how much was saved in time. */
export function InsightsPage({ onExpired,cards, t, loading, onOpenShelf, onOpenPlan }: Props) {
  const totals: Totals = useMemo(() => computeTotals(cards), [cards])
  const months = useMemo(() => monthlySeries(cards, 6), [cards])
  const slices = useMemo(() => categoryBreakdown(cards), [cards])
  const brands = useMemo(() => topBrands(cards, 5), [cards])
  const health = useMemo(() => vaultHealth(cards), [cards])
  const activity = useMemo(() => recentActivity(cards, 6), [cards])
  const rescueShare = totals.received > 0 ? (totals.rescued / totals.received) * 100 : 0

  if (loading) {
    return (
      <section className="page page--insights" aria-busy="true">
        <div className="skeleton skeleton--hero" />
        <div className="skeleton skeleton--cards" />
      </section>
    )
  }

  return (
    <section className="page page--insights">
      <header className="insights__head">
        <div>
          <p className="eyebrow">{t('insights.eyebrow')}</p>
          <h1 className="insights__title">{t('insights.title')}</h1>
          <p className="insights__sub">{t('insights.sub')}</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={onOpenPlan}>
          {t('insights.planWeek')}
        </button>
      </header>

      <div className="stat-cards">
        <article className="stat-card stat-card--in"><img className="stat-prop" src="/props/coins.webp" alt=""/>
          <p className="stat-card__label">{t('insights.received')}</p>
          <p className="stat-card__value">
            <CountUp value={totals.received} prefix={currencySymbol()} />
          </p>
          <p className="stat-card__foot">{t('insights.footReceived')}</p>
        </article>
        <article className="stat-card stat-card--used"><img className="stat-prop" src="/props/tickets.webp" alt=""/>
          <p className="stat-card__label">{t('insights.used')}</p>
          <p className="stat-card__value">
            <CountUp value={totals.used} prefix={currencySymbol()} />
          </p>
          <p className="stat-card__foot">{t('insights.footUsed')}</p>
        </article>
        <article className="stat-card stat-card--wasted"><img className="stat-prop" src="/props/clock.webp" alt=""/>
          <p className="stat-card__label">{t('insights.wasted')}</p>
          <p className="stat-card__value">
            <CountUp value={totals.wasted} prefix={currencySymbol()} />
          </p>
          <p className="stat-card__foot">
            {totals.lapsedCards} {t('insights.footWasted')}
          </p>
        </article>
        <article className="stat-card stat-card--saved"><img className="stat-prop" src="/props/piggy.webp" alt=""/>
          <p className="stat-card__label">{t('insights.saved')}</p>
          <p className="stat-card__value">
            <CountUp value={totals.saved} prefix={currencySymbol()} />
          </p>
          <p className="stat-card__foot">
            {totals.rescuedCount === 0
              ? t('insights.footSavedNone')
              : `${money(totals.rescued)} ${t('insights.footSavedSome')}`}
          </p>
        </article>
      </div>

      {/* The four headline numbers plus the named adjustment have to add up to
          everything received, or a ₹35,725 wallet reads as ₹1,000 short. */}
      <section className="reconcile" aria-label={t('insights.reconcile')}>
        <div className="reconcile__head">
          <h2 className="reconcile__title">{t('insights.reconcile')}</h2>
          <span className="reconcile__total">{money(totals.received)}</span>
        </div>
        <dl className="reconcile__rows">
          <div>
            <dt>{t('insights.reconcileUsed')}</dt>
            <dd>{money(totals.used)}</dd>
          </div>
          <div>
            <dt>{t('insights.reconcileWasted')}</dt>
            <dd>{money(totals.wasted)}</dd>
          </div>
          <div>
            <dt>{t('insights.reconcileUsable')}</dt>
            <dd>{money(totals.outstanding)}</dd>
          </div>
          {totals.archived > 0 && (
            <div>
              <dt>{t('insights.reconcileArchived')}</dt>
              <dd>{money(totals.archived)}</dd>
            </div>
          )}
          <div className={totals.adjusted > 0 ? 'reconcile__row--adjusted' : undefined}>
            <dt>{t('insights.reconcileAdjusted')}</dt>
            <dd>{money(totals.adjusted)}</dd>
          </div>
        </dl>
        {totals.adjusted > 0 && <p className="reconcile__note">{t('insights.reconcileNote')}</p>}
      </section>

      <Calendar cards={cards} count={totals.lapsedCards} lost={totals.wasted} archive={onExpired}/>
      <div className="insights__grid">
        <div className="panel panel--chart">
          <div className="panel__head">
            <h2 className="panel__title">{t('insights.monthly')}</h2>
            <span className="panel__hint">{t('insights.sixMonths')}</span>
          </div>
          <MonthlyBars points={months} legend={[t('insights.legendIn'), t('insights.legendOut')]} />
        </div>

        <div className="panel panel--donut">
          <div className="panel__head">
            <h2 className="panel__title">{t('insights.byCategory')}</h2>
          </div>
          {slices.length > 0 ? (
            <div className="donut-row">
              <CategoryDonut slices={slices} ariaLabel={t('insights.byCategory')} centreLabel={t('insights.liveBalance')} />
              <ul className="donut-legend">
                {slices.map((slice) => (
                  <li key={slice.category}>
                    <i style={{ background: categoryColor(slice.category) }} />
                    <span className="donut-legend__name">{slice.category}</span>
                    <span className="donut-legend__value">{money(slice.value)}</span>
                    <span className="donut-legend__share">{Math.round(slice.share * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="panel__empty">{t('insights.emptyCategories')}</p>
          )}
        </div>
      </div>

      <div className="insights__bottom">
        <div className={`panel rescued-panel${totals.rescuedCount === 0 ? ' rescued-panel--empty' : ''}`}>
          {totals.rescuedCount === 0 ? (
            <>
              <span className="rescued-panel__doodle" aria-hidden="true">
                <DoodleScene category="Shopping" tone="teal" />
              </span>
              <div className="rescued-panel__copy">
                <p className="eyebrow">{t('insights.rescued')}</p>
                <p className="rescued-panel__body">{t('insights.rescuedEmpty')}</p>
              </div>
            </>
          ) : (
            <>
              <div className="rescued-panel__ring">
                <Ring value={Math.round(rescueShare)} size={132} label={t('insights.rescuedLabel')} />
              </div>
              <div className="rescued-panel__copy">
                <p className="eyebrow">{t('insights.rescued')}</p>
                <p className="rescued-panel__value">{Math.round(rescueShare)}%</p>
                <p className="rescued-panel__body">
                  {t('insights.rescuedShareBody')} — {totals.rescuedCount}{' '}
                  {totals.rescuedCount === 1 ? t('insights.save') : t('insights.saves')} {t('insights.soFar')}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="panel">
          <div className="panel__head">
            <h2 className="panel__title">{t('insights.topBrands')}</h2>
            <button type="button" className="link" onClick={onOpenShelf}>
              {t('insights.shelf')}
            </button>
          </div>
          {brands.length > 0 ? (
            <ol className="brand-rank">
              {brands.map((brand, index) => {
                const max = brands[0]?.value ?? 1
                return (
                  <li key={brand.brand}>
                    <span className="brand-rank__index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="brand-rank__name">
                      <BrandLogo brand={brand.brand} size={18} />
                      {brand.brand}
                    </span>
                    <span className="brand-rank__bar">
                      <i style={{ width: `${Math.max(6, (brand.value / max) * 100)}%` }} />
                    </span>
                    <span className="brand-rank__value">{money(brand.value)}</span>
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="panel__empty">{t('insights.emptyBrands')}</p>
          )}
        </div>
      </div>

      <div className="insights__grid">
        <div className="panel">
          <div className="panel__head">
            <h2 className="panel__title">{t('home.activity')}</h2>
          </div>
          <ActivityFeed items={activity} t={t} />
        </div>
        <aside className="home__aside">
          <VaultHealthStrip health={health} loading={false} onReview={onOpenShelf} t={t} />
        </aside>
      </div>
    </section>
  )
}
