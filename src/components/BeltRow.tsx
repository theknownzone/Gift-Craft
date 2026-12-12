import type { CSSProperties } from 'react'
import type { GiftCard } from '../types'
import { categoryColor, daysUntil, money, urgencyOf } from '../lib/cards'
import { BrandLogo } from './BrandLogo'
import { TearReveal } from './TearReveal'
import { CheckIcon, CopyIcon } from './Icons'

type Props = {
  card: GiftCard
  index: number
  copied?: boolean
  fresh?: boolean
  onOpen: () => void
  onCopy: () => void
  onCopyPin?: () => void
}

function shortDate(iso: string): string {
  if (!iso) return 'no date'
  const date = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(date.getTime())) return 'no date'
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })
}

/**
 * One block of the Deadline Belt: an oversized countdown leads, then brand,
 * balance and one tap that copies exactly the printed code (the PIN has its own
 * action inside the zipper). Inside a week the whole block inverts to solid ink
 * with paper numbers.
 */
export function BeltRow({ card, index, copied = false, fresh = false, onOpen, onCopy, onCopyPin }: Props) {
  const urgency = urgencyOf(card)
  const days = daysUntil(card.expiry)
  const left = Math.max(0, days)
  const hot = urgency === 'soon'
  const num = String(left).padStart(2, '0')
  const unit = left === 0 ? 'expires today' : left === 1 ? 'day left' : 'days left'

  return (
    <article
      className={`belt__row${hot ? ' belt__row--hot' : ''}${copied ? ' is-copied' : ''}${
        fresh && !copied ? ' belt__row--fresh' : ''
      }`}
      style={{ '--tile': categoryColor(card.category), '--i': index } as CSSProperties}
    >
      <button
        type="button"
        className="belt__open"
        onClick={onOpen}
        aria-label={`Open ${card.brand}${card.expiry ? `, ${unit}` : ''}`}
      />
      <p className="belt__clock">
        <span className="belt__num" aria-hidden="true">
          {num}
        </span>
        <span className="belt__unit">{unit}</span>
      </p>
      <div className="belt__info">
        <div className="belt__ident">
          <BrandLogo brand={card.brand} size={36} />
          <div>
            <h3 className="belt__brand">{card.brand}</h3>
            <p className="belt__meta">
              {card.category} · Exp {shortDate(card.expiry)}
            </p>
          </div>
        </div>
        <p className="belt__value">
          {card.value > 0 ? (
            <>
              {money(card.value)}
              {card.originalValue && card.originalValue > card.value && (
                <span className="belt__valueWas"> of {money(card.originalValue)}</span>
              )}
            </>
          ) : (
            <span className="belt__valueUnset">No balance noted</span>
          )}
        </p>
        <div className="belt__reveal">
          <TearReveal
            code={card.code}
            pin={card.pin}
            brand={card.brand}
            compact
            onCopy={onCopy}
            onCopyPin={onCopyPin}
          />
        </div>
      </div>
      <button
        type="button"
        className={`belt__copy${copied ? ' is-copied' : ''}`}
        onClick={onCopy}
        aria-label={`Copy ${card.brand} code`}
      >
        {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
        <span>{copied ? 'Copied' : 'Copy code'}</span>
      </button>
    </article>
  )
}
