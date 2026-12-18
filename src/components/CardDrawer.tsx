import {Peek,Price} from './Pulse'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import type { GiftCard } from '../types'
import { ITEM_TYPES } from '../types'
import { CATEGORY_LIT } from '../lib/categories'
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
import { redemptionLink } from '../lib/redeem'
import { parseAmount, shareText } from '../lib/money'
import { fromPaise, limitDecimals } from '../lib/money'
import type { Translate } from '../lib/i18n'
import { templateFor } from '../lib/brandTemplates'
import { useFocusTrap } from '../lib/useFocusTrap'
import { paletteStyle } from '../lib/brandPalette'
import { BrandLogo } from './BrandLogo'
import { TearReveal } from './TearReveal'
import { VoucherCover } from './VoucherCover'
import {
  ArchiveIcon,
  ArrowIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DotsIcon,
  EditIcon,
  GiftHeartIcon,
  LockIcon,
  PinIcon,
  ShareIcon,
  TrashIcon,
} from './Icons'

/**
 * The card's own page: one collectible ticket with the balance and the time
 * left, the code and PIN in two matte panels behind the zipper, then exactly
 * three things to do — open the merchant, mark it used, or look at the log.
 * Edit, pin, archive and delete live in the three-dot menu.
 */
export type DrawerProps = {
  onPrice:(paid?:number)=>void
  card: GiftCard
  onClose: () => void
  onCopy: (card: GiftCard) => void | Promise<boolean>
  onCopyPin?: (card: GiftCard) => void | Promise<boolean>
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

function shortDate(iso: string): string {
  if (!iso) return 'no date'
  const date = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' }).toUpperCase()
}

export function CardDrawer(props: DrawerProps) {
  const {
    card,
    onClose,
    onCopy,
    onCopyPin,
    onSpend,
    onUndoSpend,
    onMarkUsed,
    onCloseUnknown,
    onEdit,
    onArchive,
    onDelete,
    onGiveAway,
    onPin,
    t,
  } = props
  const panelRef = useRef<HTMLDivElement>(null)
  useFocusTrap(panelRef)

  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(isoToday())
  const [error, setError] = useState('')
  const [recipient, setRecipient] = useState('')
  const [giving, setGiving] = useState(false)
  const [copiedMail, setCopiedMail] = useState(false)
  const [menu, setMenu] = useState(false)
  const [flash, setFlash] = useState<'code' | 'pin' | null>(null)
  const [confirmUsed, setConfirmUsed] = useState(false)
  const confirmBox = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!confirmUsed) return
    const box = confirmBox.current
    box?.focus({preventScroll:true})
    box?.scrollIntoView({block:'center',behavior:'instant'})
  }, [confirmUsed])
  const [stamping, setStamping] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const flashTimer = useRef<number | null>(null)
  const stampTimer = useRef<number | null>(null)

  const spends = useMemo(() => spendsOf(card), [card])
  const spentSoFar = spends.reduce((sum, entry) => sum + entry.amount, 0)
  const usedPercent = card.originalValue > 0 ? Math.min(100, (spentSoFar / card.originalValue) * 100) : 0
  const usedShare = shareText(Math.min(spentSoFar, card.originalValue), card.originalValue)
  const link = redemptionLink(card)
  const left = daysUntil(card.expiry)
  const shortExpiry = shortDate(card.expiry)
  const urgency = urgencyOf(card)
  const meta = ITEM_TYPES[card.itemType ?? 'giftcard']
  const template = templateFor(card.brand)
  const isLapsed = card.status === 'active' && left < 0 && card.value > 0
  const canMarkUsed = card.status === 'active' && card.value > 0

  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    panel.scrollTop = 0
    const frame = window.requestAnimationFrame(() => {
      panel.scrollTop = 0
    })
    return () => window.cancelAnimationFrame(frame)
  }, [card.id])

  useEffect(() => {
    setAmount('')
    setNote('')
    setDate(isoToday())
    setError('')
    setMenu(false)
    setConfirmUsed(false)
    setStamping(false)
  }, [card.id])

  useEffect(() => {
    return () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current)
      if (stampTimer.current !== null) window.clearTimeout(stampTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!menu) return
    function onDoc(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenu(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [menu])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (menu) {
        event.stopPropagation()
        setMenu(false)
        return
      }
      if (confirmUsed) {
        event.stopPropagation()
        setConfirmUsed(false)
        return
      }
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu, confirmUsed, onClose])

  async function copyField(field: 'code' | 'pin') {
    try {
      setFlash(null)
      const ok = field === 'code' ? await onCopy(card) : await onCopyPin?.(card)
      if (ok === false) return
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current)
      setFlash(field)
      flashTimer.current = window.setTimeout(() => setFlash(null), 1500)
    } catch {
      return
    }
  }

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

  function markUsed() {
    setConfirmUsed(false)
    setStamping(true)
    stampTimer.current = window.setTimeout(() => onMarkUsed(card), 780)
  }

  const expiryLine = isLapsed
    ? `Expired ${shortExpiry}`
    : `Exp ${shortExpiry} · ${left === 0 ? 'today' : `${left}d left`}`

  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label={`${card.brand} details`} onMouseDown={onClose}>
      <div
        className="drawer__panel vdet"
        data-cat={CATEGORY_LIT[card.category]}
        ref={panelRef}
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
        style={
          {
            ...paletteStyle(card.brand),
            '--tint': brandColor(card.brand),
            '--tint-cat': categoryColor(card.category),
          } as CSSProperties
        }
      >
        <div className="vdet__head" ref={menuRef}>
          <div className="vdet__top">
            <span className={`vdet__status vdet__status--${card.status === 'active' ? (isLapsed ? 'lapsed' : 'live') : card.status}`}>
              {card.status === 'used' ? 'Used' : card.status === 'archived' ? 'Archived' : isLapsed ? 'Expired' : 'Ready'}
            </span>
            <div className="vdet__tools">
              <button
                type="button"
                className="vdet__tool"
                aria-label={`More actions for ${card.brand}`}
                aria-haspopup="menu"
                aria-expanded={menu}
                onClick={() => setMenu((open) => !open)}
              >
                <DotsIcon size={18} />
              </button>
              <button type="button" className="vdet__tool" onClick={onClose} aria-label="Close details">
                <CloseIcon size={18} />
              </button>
            </div>
          </div>
          {menu && (
            <div className="vdet__menu" role="menu" aria-label={`Actions for ${card.brand}`}>
              <button
                type="button"
                role="menuitem"
                className="vdet__menuItem"
                onClick={() => {
                  setMenu(false)
                  onEdit(card)
                }}
              >
                <EditIcon size={15} /> Edit details
              </button>
              <button
                type="button"
                role="menuitem"
                className="vdet__menuItem"
                onClick={() => {
                  setMenu(false)
                  onPin(card)
                }}
              >
                <PinIcon size={15} /> {card.pinned ? 'Unpin from top' : 'Pin to top'}
              </button>
              <button
                type="button"
                role="menuitem"
                className="vdet__menuItem"
                onClick={() => {
                  setMenu(false)
                  onArchive(card)
                }}
              >
                <ArchiveIcon size={15} /> {card.status === 'archived' ? 'Restore' : 'Archive'}
              </button>
              {canMarkUsed && (
                <button
                  type="button"
                  role="menuitem"
                  className="vdet__menuItem"
                  onClick={() => {
                    setMenu(false)
                    onCloseUnknown(card)
                  }}
                >
                  <CheckIcon size={15} /> Close without spend
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                className="vdet__menuItem vdet__menuItem--danger"
                onClick={() => {
                  setMenu(false)
                  onDelete(card)
                }}
              >
                <TrashIcon size={15} /> Delete
              </button>
            </div>
          )}
        </div>

        <div
          className={`vdet__ticket vdet__ticket--${urgency}${stamping ? ' is-stamping' : ''}`}
        >
          <div className="vdet__cover">
            <VoucherCover brand={card.brand} category={card.category} bare />
          </div>

          <div className="vdet__body">
            <div className="vdet__idRow">
              <span className="vdet__mark">
                <BrandLogo brand={card.brand} size={28} />
              </span>
              <span className="vdet__idText">
                <span className="vdet__brand">{card.brand}</span>
                <span className="vdet__cat">
                  {meta.label} · {card.category}
                </span>
              </span>
            </div>

            <div className="vdet__money">
              <span className="vdet__label">{meta.amountLabel} left</span>
              <span className="vdet__amount">
                {money(card.value)}
                {card.originalValue > card.value && <span className="vdet__of"> of {money(card.originalValue)}</span>}
              </span>
            </div>

            <div className="vdet__metaRow">
              <span className={`vdet__exp${isLapsed ? ' is-lapsed' : ''}`}>{expiryLine}</span>
              <span className="vdet__usedShare">{usedShare} used</span>
            </div>

            <div
              className="vdet__meter"
              role="progressbar"
              aria-label={`${usedShare} of this voucher used`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(usedPercent)}
            >
              <span className="vdet__meterFill" style={{ width: `${Math.max(2, usedPercent)}%` }} />
            </div>
          </div>

          {stamping && (
            <span className="vdet__stamp" aria-hidden="true">
              USED
            </span>
          )}
        </div>

        <section className="vdet__cred" aria-label="Voucher code and PIN">
          {card.status==='active' && card.code && <Peek key={'peek'+card.id} code={card.code}/>}
          <TearReveal
            key={card.id}
            code={card.code}
            pin={card.pin}
            brand={card.brand}
            t={t}
            onCopy={() => void copyField('code')}
            onCopyPin={onCopyPin ? () => void copyField('pin') : undefined}
            details={(hide) => (
              <div className="cred">
                <div className="cred__panel">
                  <div className="cred__head">
                    <span className="cred__label">Voucher code</span>
                    <button
                      type="button"
                      className="cred__copy" data-copied={flash==='code'}
                      onClick={() => void copyField('code')}
                      aria-label={`Copy ${card.brand} voucher code`}
                    >
                      {flash === 'code' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                      <span>{flash === 'code' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="cred__value">{groupCode(card.code)}</p>
                </div>

                {card.pin && (
                  <div className="cred__panel cred__panel--pin">
                    <div className="cred__head">
                      <span className="cred__label">PIN</span>
                      <button
                        type="button"
                        className="cred__copy" data-copied={flash==='pin'}
                        onClick={() => void copyField('pin')}
                        aria-label={`Copy ${card.brand} PIN`}
                      >
                        {flash === 'pin' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                        <span>{flash === 'pin' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="cred__value cred__value--pin">{card.pin}</p>
                  </div>
                )}

                <div className="cred__foot">
                  <button type="button" className="cred__hide" onClick={hide}>
                    <LockIcon size={14} /> Hide
                  </button>
                </div>
              </div>
            )}
          />
        </section>

        <div className="vdet__actions">
          {link ? (
            <a
              className="vdet__primary"
              href={link.url}
              target="_blank"
              rel="noreferrer noopener"
              onClick={(event) => event.stopPropagation()}
            >
              Open {card.brand} website <ArrowIcon size={15} />
            </a>
          ) : (
            <p className="vdet__linkless">
              No saved site for {card.brand}. Reveal the code and paste it where you redeem.
            </p>
          )}
          {canMarkUsed && (
            <button type="button" className="vdet__usedBtn" onClick={() => setConfirmUsed(true)}>
              <CheckIcon size={18}/> Mark as used
            </button>
          )}
        </div>

        {confirmUsed && (
          <div ref={confirmBox} tabIndex={-1} className="vdet__confirm" role="alertdialog" aria-label="Mark this voucher used?">
            <p className="vdet__confirmText">
              Mark it used? The balance goes to ₹0 and the voucher stays in your history — you can undo it from the
              toast.
            </p>
            <div className="vdet__confirmRow">
              <button type="button" className="btn btn--primary" onClick={markUsed}>
                <CheckIcon size={15} /> Yes, mark used
              </button>
              <button type="button" className="btn" onClick={() => setConfirmUsed(false)}>
                Keep it
              </button>
            </div>
          </div>
        )}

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

        {card.originalValue>0 && <Price key={card.id} card={card} save={props.onPrice}/>}
        <details className="drawer__section vfold">
          <summary className="vfold__head">
            <span className="drawer__title">Spend log</span>
            <span className="panel__hint">{spends.length === 1 ? '1 entry' : `${spends.length} entries`}</span>
            <span className="vfold__chev" aria-hidden="true" />
          </summary>
          <div className="vfold__body">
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
                  placeholder="Online checkout, first of two orders"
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
          </div>
        </details>

        <details className="drawer__section vfold">
          <summary className="vfold__head">
            <span className="drawer__title">Details</span>
            <span className="vfold__chev" aria-hidden="true" />
          </summary>
          <div className="vfold__body">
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
          </div>
        </details>
      </div>
    </div>
  )
}
