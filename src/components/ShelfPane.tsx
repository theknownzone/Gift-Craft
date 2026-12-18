import type { CSSProperties } from 'react'
import type { GiftCard } from '../types'
import type { Translate } from '../lib/i18n'
import { daysUntil, groupCode, money, urgencyOf } from '../lib/cards'
import { paletteStyle } from '../lib/brandPalette'
import { BrandLogo } from './BrandLogo'
import { TearReveal } from './TearReveal'

type Props = {
  card: GiftCard
  t: Translate
  onOpen: () => void
  onCopyCode: () => void
  onCopyPin: () => void
}

/**
 * The right-hand half of the tablet shelf: the voucher the person picked, big
 * enough to read at arm's length, with the zip reveal and the two copy actions
 * that matter at a counter. Nothing here animates on its own.
 */
export function ShelfPane({ card, t, onOpen, onCopyCode, onCopyPin }: Props) {
  const days = daysUntil(card.expiry)
  const urgency = urgencyOf(card)
  const when =
    card.status === 'used'
      ? t('pane.markedUsed')
      : !card.expiry
        ? t('pane.noExpiry')
        : days < 0
          ? `${t('pane.expiredAgo')} ${Math.abs(days)} ${Math.abs(days) === 1 ? t('pane.dayAgo') : t('pane.daysAgo')}`
          : days === 0
            ? t('pane.expiresToday')
            : `${days} ${days === 1 ? t('pane.dayLeft') : t('pane.daysLeft')}`
  const recent = (card.spends ?? []).slice(-3).reverse()

  return (
    <aside
      className={`pane pane--${urgency}`}
      style={paletteStyle(card.brand) as CSSProperties}
      aria-label={`${card.brand} ${t('pane.voucher')}`}
    >
      <header className="pane__head">
        <BrandLogo brand={card.brand} size={36} />
        <div className="pane__titleWrap">
          <p className="pane__eyebrow">
            {card.source ? `${t('pane.fromSource')} ${card.source}` : t('pane.voucher')}
          </p>
          <h2 className="pane__title">{card.brand}</h2>
        </div>
        <span className={`pane__tag pane__tag--${urgency}`}>{t(`pane.urgency.${urgency}`)}</span>
      </header>

      <div className="pane__amount">
        <span className="pane__amountValue">{money(card.value)}</span>
        <span className="pane__amountLabel">{t('pane.remaining')}</span>
        {card.originalValue > card.value && (
          <span className="pane__amountWas">
            {t('pane.of')} {money(card.originalValue)}
          </span>
        )}
      </div>

      <dl className="pane__facts">
        <div>
          <dt>{t('pane.expiry')}</dt>
          <dd>{card.expiry || t('pane.notRecorded')}</dd>
        </div>
        <div>
          <dt>{t('pane.status')}</dt>
          <dd>{when}</dd>
        </div>
        <div>
          <dt>{t('pane.code')}</dt>
          <dd>
            {groupCode(card.code).slice(0, 4)}… {t('pane.masked')}
          </dd>
        </div>
      </dl>

      <TearReveal key={card.id} code={card.code} pin={card.pin} brand={card.brand} onCopy={onCopyCode} />

      <div className="pane__actions">
        <button type="button" className="btn btn--primary btn--block" onClick={onOpen}>
          {t('pane.open')}
        </button>
        <button type="button" className="btn btn--block pane-copy" onClick={onCopyCode}>
          {t('pane.copyCode')}
        </button>
        {card.pin && (
          <button type="button" className="btn btn--block pane-copy" onClick={onCopyPin}>
            {t('pane.copyPin')}
          </button>
        )}
      </div>

      {recent.length > 0 && (
        <section className="pane__history" aria-label={t('pane.recentSpend')}>
          <h3 className="pane__historyTitle">{t('pane.recentSpend')}</h3>
          <ul>
            {recent.map((entry) => (
              <li key={entry.id}>
                <span>{new Date(entry.at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
                <span>{money(entry.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="pane__foot">{t('pane.maskedNote')}</p>
    </aside>
  )
}
