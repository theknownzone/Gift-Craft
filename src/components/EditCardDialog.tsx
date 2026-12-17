import { useState } from 'react'
import type { FormEvent } from 'react'
import type { BarcodeFormat, Category, GiftCard, ItemType } from '../types'
import { CATEGORIES, ITEM_TYPES, ITEM_TYPE_KEYS } from '../types'
import { normalizeCode } from '../lib/cards'
import { fromPaise, parseAmount } from '../lib/money'

type Props = {
  card: GiftCard
  existingCodes: Set<string>
  onClose: () => void
  onSave: (card: GiftCard) => void
  onDelete: (card: GiftCard) => void
}

/** Every field a card carries, editable in one sheet. */
export function EditCardDialog({ card, existingCodes, onClose, onSave, onDelete }: Props) {
  const [brand, setBrand] = useState(card.brand)
  const [itemType, setItemType] = useState<ItemType>(card.itemType ?? 'giftcard')
  const [category, setCategory] = useState<Category>(card.category)
  const [code, setCode] = useState(card.code)
  const [pin, setPin] = useState(card.pin)
  const [value, setValue] = useState(String(fromPaise(card.value)))
  const [originalValue, setOriginalValue] = useState(String(fromPaise(card.originalValue)))
  const [expiry, setExpiry] = useState(card.expiry || '')
  const [receivedFrom, setReceivedFrom] = useState(card.receivedFrom ?? '')
  const [occasion, setOccasion] = useState(card.occasion ?? '')
  const [tags, setTags] = useState((card.tags ?? []).join(', '))
  const [note, setNote] = useState(card.note ?? '')
  const [format, setFormat] = useState<BarcodeFormat>(card.barcodeFormat ?? 'code128')
  const [error, setError] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!brand.trim() || normalizeCode(code).length < 3) {
      setError('A brand and a code of at least three characters are required.')
      return
    }
    if (normalizeCode(code) !== normalizeCode(card.code) && existingCodes.has(normalizeCode(code))) {
      setError('That code is already on the shelf.')
      return
    }
    const balance = parseAmount(value)
    const initial = parseAmount(originalValue)
    if (balance === null || initial === null) {
      setError('Enter a valid balance and original amount with up to two decimal places.')
      return
    }
    const original = Math.max(balance, initial)
    onSave({
      ...card,
      brand: brand.trim(),
      itemType,
      category,
      code: code.trim(),
      codeRaw: code.trim(),
      pin: pin.trim(),
      value: balance,
      originalValue: original,
      expiry,
      receivedFrom: receivedFrom.trim(),
      occasion: occasion.trim(),
      tags: tags
        .split(',')
        .map((tag) => tag.trim().replace(/^#/, ''))
        .filter(Boolean)
        .slice(0, 8),
      note,
      barcodeFormat: format,
      status: balance === card.value || card.status === 'archived' ? card.status
        : balance > 0 ? 'active' : 'used',
      closeKind: balance !== card.value && balance > 0 ? undefined : card.closeKind,
    })
  }

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={`Edit ${card.brand}`} onMouseDown={onClose}>
      <form className="sheet__panel sheet__panel--form" onSubmit={submit} onMouseDown={(event) => event.stopPropagation()}>
        <header className="sheet__head">
          <div>
            <p className="eyebrow">Edit</p>
            <h2 className="sheet__title">{card.brand}</h2>
          </div>
          <button type="button" className="link" onClick={onClose}>
            Cancel
          </button>
        </header>

        <div className="form-grid">
          <label className="field-wrap">
            <span className="field-label">Brand</span>
            <input className="field" value={brand} onChange={(event) => setBrand(event.target.value)} required />
          </label>
          <label className="field-wrap">
            <span className="field-label">Type</span>
            <select
              className="field field--select"
              value={itemType}
              onChange={(event) => setItemType(event.target.value as ItemType)}
            >
              {ITEM_TYPE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {ITEM_TYPES[key].label}
                </option>
              ))}
            </select>
          </label>
          <label className="field-wrap">
            <span className="field-label">Category</span>
            <select
              className="field field--select"
              value={category}
              onChange={(event) => setCategory(event.target.value as Category)}
            >
              {CATEGORIES.map((entry) => (
                <option key={entry} value={entry}>
                  {entry}
                </option>
              ))}
            </select>
          </label>
          <label className="field-wrap">
            <span className="field-label">Expiry</span>
            <input className="field" type="date" value={expiry} onChange={(event) => setExpiry(event.target.value)} />
          </label>
          <label className="field-wrap field-wrap--wide">
            <span className="field-label">Code</span>
            <input
              className="field field--mono"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoCapitalize="characters"
              required
            />
          </label>
          <label className="field-wrap">
            <span className="field-label">PIN</span>
            <input className="field field--mono" value={pin} onChange={(event) => setPin(event.target.value)} />
          </label>
          <label className="field-wrap">
            <span className="field-label">Symbol</span>
            <select
              className="field field--select"
              value={format}
              onChange={(event) => setFormat(event.target.value as BarcodeFormat)}
            >
              <option value="code128">Barcode (Code 128)</option>
              <option value="qr">QR code</option>
              <option value="none">No symbol</option>
            </select>
          </label>
          <label className="field-wrap">
            <span className="field-label">Balance</span>
            <input className="field" inputMode="numeric" value={value} onChange={(event) => setValue(event.target.value)} />
          </label>
          <label className="field-wrap">
            <span className="field-label">Original value</span>
            <input
              className="field"
              inputMode="numeric"
              value={originalValue}
              onChange={(event) => setOriginalValue(event.target.value)}
            />
          </label>
          <label className="field-wrap">
            <span className="field-label">Received from</span>
            <input
              className="field"
              value={receivedFrom}
              placeholder="Rhea, office, cashback"
              onChange={(event) => setReceivedFrom(event.target.value)}
            />
          </label>
          <label className="field-wrap">
            <span className="field-label">Occasion</span>
            <input
              className="field"
              value={occasion}
              placeholder="Birthday, Diwali"
              onChange={(event) => setOccasion(event.target.value)}
            />
          </label>
          <label className="field-wrap field-wrap--wide">
            <span className="field-label">Tags (comma separated)</span>
            <input className="field" value={tags} placeholder="family, work" onChange={(event) => setTags(event.target.value)} />
          </label>
          <label className="field-wrap field-wrap--wide">
            <span className="field-label">Note</span>
            <input className="field" value={note} maxLength={140} onChange={(event) => setNote(event.target.value)} />
          </label>
        </div>

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}

        <div className="sheet__actions">
          <button type="submit" className="btn btn--primary btn--grow">
            Save changes
          </button>
          <button type="button" className="btn btn--danger" onClick={() => onDelete(card)}>
            Delete
          </button>
        </div>
      </form>
    </div>
  )
}
