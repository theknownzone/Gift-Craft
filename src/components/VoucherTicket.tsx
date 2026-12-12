import type { CSSProperties } from 'react'
import type { GiftCard } from '../types'
import { daysUntil, money, urgencyOf } from '../lib/cards'
import { paletteStyle } from '../lib/brandPalette'
import { createT } from '../lib/i18n'
import type { Translate } from '../lib/i18n'
import { TearReveal } from './TearReveal'
import { BrandLogo } from './BrandLogo'
import { VoucherCover } from './VoucherCover'

export type VoucherTicketProps = {
  card: GiftCard
  index?: number
  copied?: boolean
  fresh?: boolean
  selected?: boolean
  /** Off when the detail pane already carries the reveal for this voucher. */
  zip?: boolean
  /** Amber "Use first" treatment inside an open merchant folder. */
  useFirst?: boolean
  /**
   * compact: one shallow row (Home's "Still to use", archive and search lists).
   * expanded: cover over a full panel, for a merchant folder or the shelf grid.
   */
  variant?: 'compact' | 'expanded'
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
 * The one voucher shape in the app: the merchant's illustrated cover clipped
 * into a single 22px silhouette, its two brand lights in opposite corners, one
 * logo, the balance, the date with the days left under it, and the zipper.
 * Home, a merchant folder, search, the archive and the detail sheet all render
 * this component, so a Nykaa voucher cannot look like two different things.
 *
 * Status badges stay on the app's own status colours, never the merchant's:
 * "Expires soon" must mean the same thing on every card in the album.
 */
export function VoucherTicket({
  card,
  index = 0,
  copied = false,
  fresh = false,
  selected = false,
  zip = true,
  useFirst = false,
  variant = 'expanded',
  onOpen,
  onCopy,
  onCopyPin,
  t = createT('en'),
}: VoucherTicketProps) {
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

  const classes = [
    'vtk',
    `vtk--${variant}`,
    useFirst ? 'vtk--next' : '',
    copied ? 'is-copied' : '',
    selected ? 'is-selected' : '',
    fresh && !copied ? 'vtk--fresh' : '',
    urgency === 'used' ? 'vtk--used' : '',
    urgency === 'archived' ? 'vtk--archived' : '',
    urgency === 'expired' ? 'vtk--expired' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <article
      className={classes}
      style={{ ...paletteStyle(card.brand), '--i': index } as CSSProperties}
      aria-label={`${card.brand} ${balance}`}
    >
      <span className="vtk__light" aria-hidden="true" />

      <div className="vtk__cover">
        <VoucherCover
          brand={card.brand}
          category={card.category}
          bare
          onOpen={onOpen}
          openLabel={`${t('card.open')} ${card.brand}`}
        />
        <span className="vtk__sheen" aria-hidden="true" />
        {stamp && (
          <span className="vtk__stamp" role="status">
            {stamp}
          </span>
        )}
      </div>

      <div className="vtk__panel">
        <span className="vtk__perf" aria-hidden="true" />

        <div className="vtk__head">
          <span className="vtk__mark" aria-hidden="true">
            <BrandLogo brand={card.brand} />
          </span>
          <button type="button" className="vtk__open" onClick={onOpen}>
            <span className="vtk__name">{card.brand}</span>
            <span className="vtk__tail">{codeTail(card.code)}</span>
          </button>
          {status && <span className={`vtk__badge vtk__badge--${status.tone}`}>{status.label}</span>}
        </div>

        <div className="vtk__amount">
          <span className="vtk__label">{t('card.balance')}</span>
          <strong className="vtk__value">{balance}</strong>
          {useFirst && <span className="vtk__next">{t('card.useFirst')}</span>}
        </div>

        <div className="vtk__due">
          <span className="vtk__date">{shortDate(card.expiry)}</span>
          <span className={`vtk__left${urgency === 'soon' ? ' is-soon' : ''}`}>{due}</span>
        </div>

        {zip && (
          <div className="vtk__zip">
            <TearReveal
              code={card.code}
              pin={card.pin}
              compact={variant === 'compact'}
              brand={card.brand}
              t={t}
              onCopy={onCopy}
              onCopyPin={onCopyPin}
            />
          </div>
        )}
      </div>
    </article>
  )
}
