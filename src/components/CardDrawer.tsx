import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { GiftCard } from '../types'
import { CATEGORY_LIT } from '../lib/categories'
import { ITEM_TYPES } from '../types'
import {
  brandColor,
  categoryColor,
  daysUntil,
  groupCode,
  isoToday,
  money,
  urgencyOf,
} from '../lib/cards'
import { spendsOf } from '../lib/spend'
import { maskedCode, redemptionLink } from '../lib/redeem'
import { parseAmount, shareText } from '../lib/money'
import { fromPaise, limitDecimals } from '../lib/money'
import type { Translate } from '../lib/i18n'
import { templateFor } from '../lib/brandTemplates'
import { useFocusTrap } from '../lib/useFocusTrap'
import { BrandLogo } from './BrandLogo'
import { TearReveal } from './TearReveal'
import {
  ArchiveIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  EditIcon,
  GiftHeartIcon,
  PinIcon,
  ShareIcon,
  TrashIcon,
} from './Icons'

/**
 * The card's own page: what is left and how much is gone, the code and PIN
 * behind the zipper, the redemption link when one is known, the spend log, every
 * detail, and the actions that change the card — claim, close, edit, archive,
 * delete, gift forward, extension request.
 */
export type DrawerProps = {
  card: GiftCard
  onClose: () => void
  onCopy: (card: GiftCard) => void | Promise<void>
  onCopyPin?: (card: GiftCard) => void | Promise<void>
  onSpend: (cardId: string, amount: number, note: string, at: string) => void
  onUndoSpend: (cardId: string, spendId: string) => void
  onMarkUsed: (card: GiftCard) => void
  onCloseUnknown: (card: GiftCard) => void
  onEdit: (card: GiftCard) => void
  onArchive: (card: GiftCard) => void
  onPin: (card: GiftCard) => void
  onDelete: (card: GiftCard) => void
  onGiveAway: (card: GiftCard, recipient: string) => void
  onOpenSource?: (card: GiftCard) => void
  t?: Translate
}

export function CardDrawer(props: DrawerProps) {
  const { card, onClose, onCopy, onCopyPin, onSpend, onUndoSpend, onMarkUsed, onCloseUnknown, onEdit, onArchive, onDelete, onGiveAway, onPin, t } = props
  const panelRef = useRef<HTMLDivElement>(null)
  useFocusTrap(panelRef)

  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(isoToday())
  const [error, setError] = useState('')
  const [recipient, setRecipient] = useState('')
  const [giving, setGiving] = useState(false)
  const [copiedMail, setCopiedMail] = useState(false)
  async function copyField(field: 'code' | 'pin') {
    try {
      if (field === 'code') await onCopy(card)
      else await onCopyPin?.(card)
    } catch {
      return
    }
  }

  const spends = useMemo(() => spendsOf(card), [card])
  const spentSoFar = spends.reduce((sum, entry) => sum + entry.amount, 0)
  const usedPercent = card.originalValue > 0 ? Math.min(100, (spentSoFar / card.originalValue) * 100) : 0
  const usedShare = shareText(Math.min(spentSoFar, card.originalValue), card.originalValue)
  const link = redemptionLink(card)
  const left = daysUntil(card.expiry)
  const shortExpiry = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })
    .format(new Date(`${card.expiry}T00:00:00`))
    .toUpperCase()
  const urgency = urgencyOf(card)
  const meta = ITEM_TYPES[card.itemType ?? 'giftcard']
  const template = templateFor(card.brand)
  const isLapsed = card.status === 'active' && left < 0 && card.value > 0

  useEffect(() => {
    setAmount('')
    setNote('')
    setDate(isoToday())
    setError('')
  }, [card.id])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function logSpend(event: FormEvent) {
    event.preventDefault()
    const value = parseAmount(amount)
    if (value === null || value <= 0) {
      setError('Enter rupees, up to two paise digits — 25, 25.50 or 1,250.')
      return
    }
    if (value > card.value) {
      setError(`That is more than the ${money(card.value)} left on this card.`)
      return
    }
    onSpend(card.id, value, note, date)
    setAmount('')
    setNote('')
    setError('')
  }

  const extensionEmail = `Subject: Request to extend gift card ${groupCode(card.code)}

Hello ${card.brand} team,

I have a ${card.brand} gift card (code ${groupCode(card.code)}) with ${money(card.value)} remaining that expired on ${card.expiry || 'recently'}. I was unable to use it in time.

Could you please extend the validity, or move the balance to a new card? I am happy to share a photo of the card as proof of purchase.

Thank you,
[your name]
[phone number on the account]`

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(extensionEmail)
      setCopiedMail(true)
      window.setTimeout(() => setCopiedMail(false), 2000)
    } catch {
      setError('Clipboard was blocked — select the text below and copy it.')
    }
  }

  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label={`${card.brand} details`} onMouseDown={onClose}>
      <div
        className="drawer__panel"
        data-cat={CATEGORY_LIT[card.category]}
        ref={panelRef}
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="drawer__bar" aria-hidden="true" />

        <header className={`drawer__head drawer__head--${urgency}`}>
          <BrandLogo brand={card.brand} size={44} />
          <div className="drawer__ident">
            <p className="drawer__brand">{card.brand}</p>
            <p className="drawer__meta">
              {meta.label} · {card.category}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close details">
            <CloseIcon size={20} />
          </button>
        </header>

        <div
          className="drawer__card"
          style={{
            background: `linear-gradient(135deg, ${brandColor(card.brand)}22, ${categoryColor(card.category)}14)`,
          }}
        >
          <div className="drawer__balance">
            <p className="drawer__balanceLabel">{meta.amountLabel} left</p>
            <p className="drawer__balanceValue">
              {money(card.value)}
              {card.originalValue > card.value && (
                <span className="drawer__balanceOf"> of {money(card.originalValue)}</span>
              )}
            </p>
          </div>
          <div className="drawer__deadline">
            <span className={`drawer__deadline-left drawer__deadline-left--${urgency}`}>
              {isLapsed ? 'Expired' : left === 0 ? 'Expires today' : `${left} ${left === 1 ? 'day' : 'days'} left`}
            </span>
            <span className="drawer__deadline-exp">Exp {shortExpiry}</span>
          </div>
          <div className="drawer__progress">
            <span style={{ width: `${usedPercent}%` }} />
          </div>
          <p className="drawer__progressText">
            {usedShare} used · {money(spentSoFar)} spent
            {isLapsed && <span className="drawer__lapsed"> · expired</span>}
          </p>
        </div>

        <section className="drawer__section drawer__claim">
          <div className="drawer__claimHead">
            <h3 className="drawer__title">Redeem this voucher</h3>
            <span className="drawer__claimBrand">
              {card.brand} · exp {shortExpiry}
            </span>
          </div>

          <div className="drawer__codeBlock">
            <p className="eyebrow">Code</p>
            <TearReveal
              code={card.code}
              pin={card.pin}
              brand={card.brand}
              t={t}
              onCopy={() => void copyField('code')}
              onCopyPin={onCopyPin ? () => void copyField('pin') : undefined}
            />
            <p className="drawer__masked">
              <span className="drawer__maskedLabel">Closed shows</span> {maskedCode(card.code)}
              {card.pin ? ' and a masked PIN' : ''}. Open the zipper to copy either one.
            </p>
          </div>

          {link ? (
            <>
              <a
                className="btn btn--primary btn--block"
                href={link.url}
                target="_blank"
                rel="noreferrer noopener"
                onClick={(event) => event.stopPropagation()}
              >
                <ShareIcon size={16} /> Open redemption link
              </a>
              <p className="drawer__domain">
                Opens <strong>{link.host}</strong> in your browser. Paste the code there, then come back here.
              </p>
            </>
          ) : (
            <p className="drawer__hint">
              No saved link for {card.brand}. Copy the code into the brand's app or website — that is the only
              place a code can be redeemed.
            </p>
          )}

          <p className="drawer__hint drawer__hint--quiet">
            Card Crate only updates your own wallet. It cannot see what the merchant does with a code or a link.
          </p>

          <div className="drawer__actions">
            <button type="button" className="btn btn--primary" onClick={() => onMarkUsed(card)}>
              <CheckIcon size={16} /> Mark as used
            </button>
            {card.status === 'active' && card.value > 0 && (
              <button type="button" className="btn" onClick={() => onCloseUnknown(card)}>
                Close without recording spend
              </button>
            )}
            <button type="button" className="btn" onClick={() => onEdit(card)}>
              <EditIcon size={16} /> Edit
            </button>
            <button type="button" className="btn" onClick={() => onArchive(card)}>
              <ArchiveIcon size={16} /> {card.status === 'archived' ? 'Restore' : 'Archive'}
            </button>
            <button type="button" className="btn" onClick={() => onPin(card)} aria-pressed={Boolean(card.pinned)}>
              <PinIcon size={16} /> {card.pinned ? 'Unpin' : 'Pin to top'}
            </button>
            <button type="button" className="btn btn--danger" onClick={() => onDelete(card)}>
              <TrashIcon size={16} /> Delete
            </button>
          </div>
        </section>

        {isLapsed && (
          <section className="drawer__section drawer__section--warn">
            <h3 className="drawer__title">Ask for an extension</h3>
            <p className="drawer__hint">
              {money(card.value)} lapsed on {card.expiry}. Some brands extend as a courtesy — a short, polite note
              is the whole trick.
            </p>
            <div className="drawer__actions">
              {template && (
                <a className="btn" href={template.site} target="_blank" rel="noreferrer noopener">
                  <ShareIcon size={15} /> {card.brand} support
                </a>
              )}
              <button type="button" className="btn" onClick={() => void copyEmail()}>
                {copiedMail ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                {copiedMail ? 'Email copied' : 'Copy email template'}
              </button>
            </div>
            <pre className="drawer__email">{extensionEmail}</pre>
          </section>
        )}

        <section className="drawer__section">
          <div className="panel__head">
            <h3 className="drawer__title">Spend log</h3>
            <span className="panel__hint">{spends.length === 1 ? '1 entry' : `${spends.length} entries`}</span>
          </div>

          {card.status === 'active' && card.value > 0 && (
            <form className="spend-form" onSubmit={logSpend}>
              <div className="spend-form__row">
                <label className="field-wrap">
                  <span className="field-label">Amount</span>
                  <input
                    className="field"
                    inputMode="decimal"
                    value={amount}
                    placeholder={`up to ${fromPaise(card.value)}`}
                    onChange={(event) => setAmount(limitDecimals(event.target.value))}
                  />
                </label>
                <label className="field-wrap">
                  <span className="field-label">Date</span>
                  <input
                    className="field"
                    type="date"
                    value={date}
                    max={isoToday()}
                    onChange={(event) => setDate(event.target.value || isoToday())}
                  />
                </label>
              </div>
              <label className="field-wrap">
                <span className="field-label">Note</span>
                <input
                  className="field"
                  value={note}
                  placeholder="Lunch at the counter"
                  maxLength={80}
                  onChange={(event) => setNote(event.target.value)}
                />
              </label>
              {error && (
                <p className="field-error" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="btn btn--primary btn--block">
                Log a spend
              </button>
            </form>
          )}

          {spends.length > 0 ? (
            <ul className="spend-list">
              {[...spends]
                .sort((a, b) => b.at.localeCompare(a.at))
                .map((entry) => (
                  <li key={entry.id}>
                    <span className="spend-list__dot" aria-hidden="true" />
                    <span className="spend-list__body">
                      <span className="spend-list__note">{entry.note || 'Spend'}</span>
                      <span className="spend-list__at">
                        {new Date(entry.at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </span>
                    </span>
                    <span className="spend-list__amount">−{money(entry.amount)}</span>
                    <button
                      type="button"
                      className="spend-list__undo"
                      onClick={() => onUndoSpend(card.id, entry.id)}
                      aria-label={`Undo the ${money(entry.amount)} spend`}
                    >
                      Undo
                    </button>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="drawer__hint">No spends logged yet. Each one drops the balance and keeps the receipt.</p>
          )}
        </section>

        <section className="drawer__section">
          <h3 className="drawer__title">Details</h3>
          <dl className="facts">
            <div>
              <dt>Received from</dt>
              <dd>{card.receivedFrom || '—'}</dd>
            </div>
            <div>
              <dt>Occasion</dt>
              <dd>{card.occasion || '—'}</dd>
            </div>
            <div>
              <dt>Added</dt>
              <dd>{card.addedAt || '—'}</dd>
            </div>
            <div>
              <dt>Expires</dt>
              <dd>{card.expiry || 'no date'}</dd>
            </div>
          </dl>
          {card.tags && card.tags.length > 0 && (
            <div className="chips chips--wrap">
              {card.tags.map((tag) => (
                <span key={tag} className="chip chip--static">
                  #{tag}
                </span>
              ))}
            </div>
          )}
          {card.note && <p className="drawer__note">{card.note}</p>}

          {card.status === 'active' && card.value > 0 && (
            <div className="give">
              {giving ? (
                <form
                  className="give__form"
                  onSubmit={(event) => {
                    event.preventDefault()
                    if (!recipient.trim()) return
                    onGiveAway(card, recipient.trim())
                    setGiving(false)
                  }}
                >
                  <label className="field-wrap">
                    <span className="field-label">Who gets it?</span>
                    <input
                      className="field"
                      value={recipient}
                      placeholder="Rhea"
                      onChange={(event) => setRecipient(event.target.value)}
                    />
                  </label>
                  <button type="submit" className="btn btn--primary">
                    Mark as given
                  </button>
                </form>
              ) : (
                <button type="button" className="btn" onClick={() => setGiving(true)}>
                  <GiftHeartIcon size={16} /> Gift this forward
                </button>
              )}
              {card.givenTo && <p className="drawer__hint">Given to {card.givenTo}.</p>}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
