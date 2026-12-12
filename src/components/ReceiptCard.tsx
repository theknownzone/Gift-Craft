import type { Totals } from '../lib/insights'
import type { GiftCard } from '../types'
import { money } from '../lib/cards'

type Props = {
  totals: Totals
  next: GiftCard | null
  t: (key: string) => string
}

/**
 * The torn paper receipt that closes the dashboard: the same numbers as the
 * balance card, printed the way a shop prints them, with a punched top edge
 * and a ragged tear at the bottom.
 */
export function ReceiptCard({ totals, next, t }: Props) {
  const rows = [
    { key: t('receipt.live'), value: String(totals.liveCards) },
    { key: t('receipt.lapsed'), value: money(totals.wasted) },
  ]

  return (
    <section className="receipt" aria-label={t('receipt.title')}>
      <header className="receipt__head">
        <span className="receipt__brand">Card Crate</span>
        <span className="receipt__tag">{t('receipt.tag')}</span>
      </header>

      <div className="receipt__amount">
        <span className="receipt__label">{t('receipt.usable')}</span>
        <strong className="receipt__total">{money(totals.outstanding)}</strong>
      </div>

      <dl className="receipt__rows">
        {rows.map((row) => (
          <div className="receipt__row" key={row.key}>
            <dt>{row.key}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
        {next && (
          <div className="receipt__row">
            <dt>{t('receipt.next')}</dt>
            <dd>
              {next.brand} · {money(next.value)}
            </dd>
          </div>
        )}
      </dl>

      <div className="receipt__tear" aria-hidden="true" />
      <p className="receipt__foot">
        <span className="receipt__stamp" aria-hidden="true">
          <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
            <circle cx="16" cy="16" r="13" fill="#2f9e63" stroke="#17110f" strokeWidth="2" />
            <path d="M10 16.5l4.2 4.2L22 12" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        {t('receipt.foot')}
      </p>
    </section>
  )
}
