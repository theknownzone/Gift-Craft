import { useEffect, useRef, useState } from 'react'
import type { GiftCard } from '../types'
import type { Translate } from '../lib/i18n'
import { groupCode, money, daysUntil, urgencyOf } from '../lib/cards'
import { Barcode } from './Barcode'
import { CheckIcon, CloseIcon, CopyIcon, ChevronIcon, EyeIcon } from './Icons'

type Props = {
  cards: GiftCard[]
  startId: string
  t: Translate
  onClose: () => void
  onCopy: (card: GiftCard) => void
}

/**
 * The counter mode: a white, high-brightness screen with the code, the PIN and a
 * scannable symbol, swipeable between cards. Nothing else on screen competes.
 * When the card carries the screenshot it was read from, that crop is offered
 * as the original — and every symbol drawn from text says so, so nobody points
 * a shop scanner at a barcode this app made up.
 */
export function ShowAtStore({ cards, startId, t, onClose, onCopy }: Props) {
  const ordered = [...cards].sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry))
  const startIndex = Math.max(0, ordered.findIndex((card) => card.id === startId))
  const [index, setIndex] = useState(startIndex)
  const [showPin, setShowPin] = useState(false)
  const [format, setFormat] = useState<'code128' | 'qr'>('code128')
  const [source, setSource] = useState<'drawn' | 'captured'>('drawn')
  const [copied, setCopied] = useState(false)
  const touch = useRef<number | null>(null)
  const card = ordered[index]
  const hasOriginal = Boolean(card?.image)

  useEffect(() => {
    document.body.classList.add('is-store-mode')
    return () => document.body.classList.remove('is-store-mode')
  }, [])

  useEffect(() => {
    setShowPin(false)
    setCopied(false)
    setFormat(card?.barcodeFormat === 'qr' ? 'qr' : 'code128')
    setSource('drawn')
  }, [index, card?.barcodeFormat])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') setIndex((value) => Math.min(ordered.length - 1, value + 1))
      if (event.key === 'ArrowLeft') setIndex((value) => Math.max(0, value - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, ordered.length])

  if (!card) return null
  const urgency = urgencyOf(card)
  const left = daysUntil(card.expiry)
  const when =
    left < 0
      ? `${t('pane.expiredAgo')} ${Math.abs(left)} ${Math.abs(left) === 1 ? t('pane.dayAgo') : t('pane.daysAgo')}`
      : left === 0
        ? t('pane.expiresToday')
        : `${left} ${left === 1 ? t('pane.dayLeft') : t('pane.daysLeft')}`

  function copy() {
    onCopy(card)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div
      className="store"
      role="dialog"
      aria-modal="true"
      aria-label={`${card.brand} — ${t('pane.voucher')}`}
      onTouchStart={(event) => {
        touch.current = event.touches[0]?.clientX ?? null
      }}
      onTouchEnd={(event) => {
        if (touch.current === null) return
        const delta = (event.changedTouches[0]?.clientX ?? touch.current) - touch.current
        if (delta < -50) setIndex((value) => Math.min(ordered.length - 1, value + 1))
        if (delta > 50) setIndex((value) => Math.max(0, value - 1))
        touch.current = null
      }}
    >
      <div className="store__top">
        <div>
          <p className="store__eyebrow">{card.brand}</p>
          <p className={`store__meta store__meta--${urgency}`}>
            {when}
            <span aria-hidden="true"> · </span>
            {money(card.value)}
          </p>
        </div>
        <button type="button" className="store__close" onClick={onClose} aria-label={t('store.close')}>
          <CloseIcon size={22} />
        </button>
      </div>

      {source === 'captured' && card.image ? (
        <div className="store__symbol store__symbol--photo">
          <img src={card.image} alt={`${card.brand} — ${t('store.captured')}`} />
        </div>
      ) : (
        <div className="store__symbol">
          <Barcode value={card.code} format={format} height={92} showValue={false} />
        </div>
      )}

      <p className="store__source">
        {source === 'captured' ? t('store.captured') : t('store.generated')}
      </p>

      <p className="store__code" aria-label={`${t('pane.code')} ${groupCode(card.code)}`}>
        {groupCode(card.code)}
      </p>

      <div className="store__actions">
        <button type="button" className={`btn btn--big pane-copy ${copied ? 'is-done' : ''}`} onClick={copy}>
          {copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
          {copied ? t('store.copied') : t('store.copyCode')}
        </button>
        {card.pin ? (
          <button type="button" className="btn btn--big" onClick={() => setShowPin((value) => !value)}>
            <EyeIcon size={18} />
            PIN {showPin ? <strong className="store__pin">{card.pin}</strong> : '••••'}
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn--big"
          onClick={() => setFormat((value) => (value === 'qr' ? 'code128' : 'qr'))}
          disabled={source === 'captured'}
        >
          {format === 'qr' ? t('store.useBarcode') : t('store.useQr')}
        </button>
      </div>

      {hasOriginal && (
        <div className="store__source-toggle" role="group" aria-label={t('store.symbolAria')}>
          <button
            type="button"
            className={source === 'drawn' ? 'is-on' : ''}
            onClick={() => setSource('drawn')}
            aria-pressed={source === 'drawn'}
          >
            {t('store.showDrawn')}
          </button>
          <button
            type="button"
            className={source === 'captured' ? 'is-on' : ''}
            onClick={() => setSource('captured')}
            aria-pressed={source === 'captured'}
          >
            {t('store.showOriginal')}
          </button>
        </div>
      )}

      <div className="store__nav">
        <button
          type="button"
          className="store__arrow"
          onClick={() => setIndex((value) => Math.max(0, value - 1))}
          disabled={index === 0}
          aria-label={t('store.prev')}
        >
          <ChevronIcon size={22} />
        </button>
        <div className="store__dots" aria-label={`${index + 1} / ${ordered.length}`}>
          {ordered.slice(0, 9).map((entry, dot) => (
            <span key={entry.id} className={dot === index ? 'is-on' : ''} />
          ))}
          <span className="store__count">
            {index + 1}/{ordered.length}
          </span>
        </div>
        <button
          type="button"
          className="store__arrow store__arrow--next"
          onClick={() => setIndex((value) => Math.min(ordered.length - 1, value + 1))}
          disabled={index === ordered.length - 1}
          aria-label={t('store.next')}
        >
          <ChevronIcon size={22} />
        </button>
      </div>

      <p className="store__hint">{t('store.hint')}</p>
    </div>
  )
}
