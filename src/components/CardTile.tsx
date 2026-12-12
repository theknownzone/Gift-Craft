import type { GiftCard } from '../types'
import { categoryColor, daysUntil, money, urgencyOf } from '../lib/cards'
import { brandColor } from '../lib/brands'
import { createT } from '../lib/i18n'
import type { Translate } from '../lib/i18n'
import { TearReveal } from './TearReveal'
import { BrandLogo } from './BrandLogo'
import { VoucherCover } from './VoucherCover'

type Props = {
  card: GiftCard
  index: number
  copied?: boolean
  fresh?: boolean
  selected?: boolean
  /** Off when the detail pane already carries the reveal for this voucher. */
  zip?: boolean
  /** Amber "Use first" treatment inside an open merchant folder. */
  useFirst?: boolean
  /** Compact paper ticket, used inside a merchant folder. */
  ticket?: boolean
  onOpen: () => void
  onCopy: () => void
  onCopyPin?: () => void
  t?: Translate
}

function shortDate(iso: string): string {
  if (!iso) return '—'
  const date = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(date.getTime())) return 'no date'
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

/** Last four characters of the code, so two vouchers from one shop differ. */
function codeTail(code: string): string {
  const clean = code.replace(/[^a-z0-9]/gi, '')
  if (clean.length < 4) return ''
  return `••${clean.slice(-4)}`
}

/**
 * One voucher, catalogue style: the merchant's cover on top, then a strip that
 * never changes shape — balance, the date plus days left, and the zipper.
 */
export function CardTile({ card, index, copied = false, fresh = false, selected = false, zip = true, useFirst = false, ticket = false, onOpen, onCopy, onCopyPin, t = createT('en') }: Props) {
  const urgency = urgencyOf(card)
  const days = daysUntil(card.expiry)
  const due =
    urgency === 'used'
      ? t('card.used')
      : urgency === 'archived'
        ? t('card.archived')
        : !card.expiry
          ? t('card.noExpiry')
          : days < 0
            ? t('card.expired')
            : days === 0
              ? t('card.expiresToday')
              : days === 1
                ? `1 ${t('card.dayLeft')}`
                : `${days} ${t('card.daysLeft')}`

  const status =
    urgency === 'used'
      ? { label: t('card.badgeUsed'), tone: 'used' }
      : urgency === 'expired'
        ? { label: t('card.badgeExpired'), tone: 'expired' }
        : urgency === 'soon'
          ? { label: t('card.badgeSoon'), tone: 'soon' }
          : null

  const stamp = copied ? t('card.copied') : fresh ? t('card.added') : null

  /* A card with no readable amount says so; a spent one says so. ₹0 alone is
     the "used" wording, never a claim about money that was never known. */
  const balance = card.amountUnknown
    ? t('card.amountUnknown')
    : card.value > 0
      ? money(card.value)
      : card.status === 'used' || (card.spends?.length ?? 0) > 0 || card.originalValue > 0
        ? t('card.usedZero')
        : t('card.noBalance')

  if (ticket) {
    return (
      <article
        className={`ticket${useFirst ? ' ticket--next' : ''}${copied ? ' is-copied' : ''}${
          fresh && !copied ? ' ticket--fresh' : ''
        }${card.status !== 'active' ? ' ticket--quiet' : ''}`}
        style={
          {
            '--tile': categoryColor(card.category),
            '--ticket-brand': brandColor(card.brand),
            '--i': index,
          } as React.CSSProperties
        }
      >
        <span className="ticket__ribbon" aria-hidden="true" />
        <div className="ticket__top">
          <BrandLogo brand={card.brand} size={30} className="ticket__mark" />
          <button
            type="button"
            className="ticket__open"
            onClick={onOpen}
            aria-label={`${t('card.open')} ${card.brand}, ${balance}, ${due}${
              codeTail(card.code) ? `, ending ${codeTail(card.code).replace('••', '')}` : ''
            }`}
          >
            <span className="ticket__name">{card.brand}</span>
            <span className="ticket__value">{balance}</span>
          </button>
          <span className="ticket__tail" aria-hidden="true">
            {codeTail(card.code) || '—'}
          </span>
        </div>
        <div className="ticket__meta">
          <span className="ticket__expiry">
            {shortDate(card.expiry)} · {due}
          </span>
          {status && <span className={`ticket__badge ticket__badge--${status.tone}`}>{status.label}</span>}
          {useFirst && <span className="ticket__next">{t('card.useFirst')}</span>}
          {stamp && (
            <span className="ticket__stamp" aria-hidden="true">
              {stamp}
            </span>
          )}
        </div>
        <div className="ticket__zip">
          <TearReveal
            code={card.code}
            pin={card.pin}
            brand={card.brand}
            compact
            t={t}
            onCopy={onCopy}
            onCopyPin={onCopyPin}
          />
        </div>
      </article>
    )
  }
  const classes = [
    'card',
    `card--${urgency}`,
    copied ? 'is-copied' : '',
    fresh && !copied ? 'card--fresh' : '',
    selected ? 'is-selected' : '',
    card.pinned ? 'card--pinned' : '',
    useFirst ? 'card--use-first' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <article
      className={classes}
      style={{ '--tile': categoryColor(card.category), '--i': index } as React.CSSProperties}
    >
      {useFirst && <span className="card__useFirst">{t('card.useFirst')}</span>}
      <VoucherCover
        brand={card.brand}
        category={card.category}
        suffix={codeTail(card.code)}
        onOpen={onOpen}
        openLabel={`${t('card.open')} ${card.brand}, ${balance}, ${due}`}
      >
        {status && <span className={`cover__chip cover__chip--${status.tone}`}>{status.label}</span>}
        {card.pinned && <span className="cover__pin" title={t('card.pinnedHint')} aria-hidden="true" />}
        {stamp && (
          <span className={`cover__stamp${fresh && !copied ? ' cover__stamp--fresh' : ''}`} aria-hidden="true">
            {stamp}
          </span>
        )}
      </VoucherCover>

      <div className={`card__strip${zip ? '' : ' card__strip--plain'}`}>
        <div className="card__cell card__cell--value">
          <span className="card__cell-label">{t('card.balance')}</span>
          <span className="card__cell-value">{balance}</span>
        </div>
        <div className="card__cell card__cell--due">
          <span className="card__cell-label">{t('card.expiresOn')}</span>
          <span className="card__cell-due">
            <span>{shortDate(card.expiry)}</span>
            <span>{due}</span>
          </span>
        </div>
        {zip && (
          <TearReveal
            code={card.code}
            pin={card.pin}
            brand={card.brand}
            compact
            t={t}
            onCopy={onCopy}
            onCopyPin={onCopyPin}
          />
        )}
      </div>
    </article>
  )
}
