import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Category, GiftCard } from '../types'
import { CATEGORIES } from '../types'
import { isoIn, newCard, normalizeCode } from '../lib/cards'
import { parseAmount } from '../lib/money'
import { extractCard, extractCards } from '../lib/extract'
import { BRAND_NAMES, findBrand } from '../lib/brands'
import { scanScreenshot } from '../lib/ocr'
import { feedback } from '../lib/feedback.ts'
import { useFocusTrap } from '../lib/useFocusTrap'
import { BrandLogo } from './BrandLogo'
import { CloseIcon, ImageIcon, PlusIcon } from './Icons'

type Props = {
  existingCodes: Set<string>
  initialBrand?: string
  initialImage?: File
  onClose: () => void
  onReview: (source: File | string) => void
  onAdd: (card: GiftCard) => void
}

type Errors = Partial<Record<'brand' | 'code' | 'value' | 'expiry' | 'image', string>>
type AutoFields = Partial<Record<'brand' | 'code' | 'pin' | 'value' | 'expiry', number>>

const MAX_IMAGE_BYTES = 12_000_000

export function AddCardDialog({ existingCodes, initialBrand, initialImage, onReview, onClose, onAdd }: Props) {
  const brandRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const [brand, setBrand] = useState(initialBrand ?? '')
  const [code, setCode] = useState('')
  const [pin, setPin] = useState('')
  const [value, setValue] = useState('')
  const [expiry, setExpiry] = useState('')
  const [category, setCategory] = useState<Category>(findBrand(initialBrand ?? '')?.category ?? 'Shopping')
  const [categoryTouched, setCategoryTouched] = useState(false)
  const [note, setNote] = useState('')
  const [image, setImage] = useState<string | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [scanning, setScanning] = useState(false)
  const [scanStage, setScanStage] = useState<'reading' | 'loading'>('loading')
  const [scanProgress, setScanProgress] = useState(0)
  const [auto, setAuto] = useState<AutoFields>({})
  const [batch, setBatch] = useState<{ source: File | string; count: number }>()
  const [scanDone, setScanDone] = useState(false)

  useEffect(() => {
    brandRef.current?.focus()
  }, [])

  useFocusTrap(dialogRef)

  const scanRef = useRef<(file: File) => void>(() => undefined)
  const textRef = useRef<(text: string) => void>(() => undefined)
  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items
      if (!items) return
      const file = Array.from(items)
        .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .find((candidate): candidate is File => Boolean(candidate))
      if (file) {
        event.preventDefault()
        scanRef.current(file)
        return
      }
      const text = event.clipboardData?.getData('text/plain') ?? ''
      if (event.target instanceof HTMLInputElement && !text.includes('\n')) return
      if (text.trim().length > 6) {
        event.preventDefault()
        textRef.current(text)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  const scan = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        setErrors((prev) => ({ ...prev, image: 'That file is not an image.' }))
        return
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setErrors((prev) => ({ ...prev, image: 'Keep the screenshot under 12 MB.' }))
        return
      }

      setBatch(undefined)
      setScanning(true)
      setScanDone(false)
      setScanProgress(0)
      setErrors((prev) => ({ ...prev, image: undefined }))

      try {
        const result = await scanScreenshot(file, (stage, progress) => {
          setScanStage(stage === 'reading' ? 'reading' : 'loading')
          setScanProgress(progress)
        })

        setImage(result.shot)
        if (result.pages.length > 1) {
          setBatch({source: file, count: result.pages.length})
          return
        }
        const filled: AutoFields = {}
        if (!brand && result.brand) {
          setBrand(result.brand.value)
          filled.brand = result.brand.confidence
        }
        if (!code && result.code) {
          setCode(result.code.value)
          filled.code = result.code.confidence
        }
        if (!pin && result.pin) {
          setPin(result.pin.value)
          filled.pin = result.pin.confidence
        }
        if (!value && result.value) {
          setValue(result.value.value)
          filled.value = result.value.confidence
        }
        if (!expiry && result.expiry) {
          setExpiry(result.expiry.value)
          filled.expiry = result.expiry.confidence
        }
        if (result.brand && category === 'Shopping') setCategory(result.category)
        if (!note.trim() && result.txn) setNote(`Txn ${result.txn.value}`)
        setAuto((prev) => ({ ...prev, ...filled }))
        setScanDone(Object.keys(filled).length > 0)
      } catch (error) {
        setErrors((prev) => ({
          ...prev,
          image:
            error instanceof Error
              ? `The reader could not start: ${error.message}`
              : 'The reader could not start.',
        }))
      } finally {
        setScanning(false)
      }
    },
    [brand, code, pin, value, expiry, category],
  )

  scanRef.current = (file: File) => void scan(file)

  textRef.current = (raw: string) => {
    const pages = extractCards(raw)
    if (pages.length > 1) {
      setBatch({source: raw, count: pages.length})
      return
    }
    setBatch(undefined)
    const result = pages[0] ?? extractCard(raw)
    if (result.brand && !brand.trim()) setBrand(result.brand.value)
    if (result.code && !code.trim()) setCode(result.code.value)
    if (result.pin && !pin.trim()) setPin(result.pin.value)
    if (result.value && !value.trim()) setValue(result.value.value)
    if (result.expiry && !expiry) setExpiry(result.expiry.value)
    if (result.txn && !note.trim()) setNote(`Txn ${result.txn.value}`)
    if (result.brand) setCategory(result.category)
    setScanDone(true)
    feedback('tick')
  }

  const scannedInitial = useRef(false)

  useEffect(() => {
    if (!initialImage || scannedInitial.current) return
    scannedInitial.current = true
    void scan(initialImage)
  }, [initialImage, scan])

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    const cleanBrand = brand.trim()
    const cleanCode = normalizeCode(code)
    const amount = parseAmount(value) ?? 0

    if (cleanBrand.length < 2) next.brand = 'Add the company name.'
    if (cleanCode.length < 4) next.code = 'A code needs at least 4 characters.'
    else if (existingCodes.has(cleanCode)) next.code = 'That code is already on the shelf.'
    if (amount <= 0) next.value = 'Use rupees, up to two digits after the dot: 500 or 125.50.'
    if (!expiry) next.expiry = 'Pick the expiry date printed on the card.'
    else if (expiry < isoIn(0)) next.expiry = "Expiry can't be in the past."

    setErrors(next)
    if (Object.keys(next).length > 0) return

    onAdd(
      newCard({
        brand: cleanBrand,
        code: cleanCode,
        pin: pin.trim(),
        value: amount,
        expiry,
        category,
        note: note.trim(),
        image,
      }),
    )
  }

  const chip = (field: keyof AutoFields) =>
    auto[field] !== undefined ? (
      <span className="detect-chip" title={`Read from the screenshot (${Math.round(auto[field]! * 100)}% sure)`}>
        scanned
      </span>
    ) : null

  return createPortal(
    <div className="overlay overlay--center" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        className="dialog glass"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="dialog__head" role="presentation"><img className="sheet-prop" src="/props/wrapped.webp" alt=""/>
          <div>
            <p className="eyebrow eyebrow--sm">New record</p>
            <h2 id="add-title" className="dialog__title">
              Add a gift card
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close the add card dialog"
          >
            <CloseIcon />
          </button>
        </header>

        <form className="form" onSubmit={submit} noValidate>
          {batch && <div role="status">
            <p>Found {batch.count} vouchers. Review them together or continue with manual entry.</p>
            <button type="button" className="btn btn--primary" onClick={() => onReview(batch.source)}>
              Review all {batch.count} vouchers
            </button>
          </div>}
          <div className="field">
            <label htmlFor="shot">Screenshot</label>
            {image ? (
              <div className="shot-preview">
                <img src={image} alt="Screenshot you selected" />
                <div className="shot-preview__side">
                  {scanning ? (
                    <p className="scan-progress" role="status">
                      {scanStage === 'reading'
                        ? `Reading text ${Math.round(scanProgress * 100)}%`
                        : 'Loading the reader…'}
                      <span className="scan-progress__bar" aria-hidden="true">
                        <span style={{ width: `${Math.max(4, scanProgress * 100)}%` }} />
                      </span>
                    </p>
                  ) : (
                    <p className="shot-preview__status" role="status">
                      {scanDone ? 'Details filled in below — check them.' : 'Saved with the card.'}
                    </p>
                  )}
                  <label className="btn btn--ghost btn--sm">
                    Replace
                    <input
                      className="sr-only"
                      type="file"
                      accept="image/*"
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        if (file) void scan(file)
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => {
                      setImage(null)
                      setAuto({})
                      setScanDone(false)
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : scanning ? (
              <p className="scan-progress scan-progress--block" role="status">
                {scanStage === 'reading'
                  ? `Reading text ${Math.round(scanProgress * 100)}%`
                  : 'Loading the reader…'}
                <span className="scan-progress__bar" aria-hidden="true">
                  <span style={{ width: `${Math.max(4, scanProgress * 100)}%` }} />
                </span>
              </p>
            ) : (
              <label className="file-drop file-drop--scan" htmlFor="shot">
                <ImageIcon size={18} />
                <span className="file-drop__text">Add screenshot</span>
                <span className="file-drop__hint">Reads code, PIN, balance</span>
              </label>
            )}
            <input
              id="shot"
              className="sr-only"
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void scan(file)
              }}
            />
            {errors.image && <p className="field__error">{errors.image}</p>}
          </div>

          <div className="field">
            <label htmlFor="brand">
              Company {chip('brand')}
            </label>
            <div className="field__with-logo">
              {brand.trim().length > 1 && <BrandLogo brand={brand} size={34} />}
              <input
                ref={brandRef}
                id="brand"
                name="brand"
                value={brand}
                onChange={(event) => {
                  const next = event.target.value
                  setBrand(next)
                  // The folder follows the merchant unless the user has chosen one:
                  // a Nykaa code filed under Shopping never shows up in Beauty.
                  if (!categoryTouched) {
                    setCategory(findBrand(next)?.category ?? 'Shopping')
                  }
                  // Clear a resolved error the moment the field is valid again:
                  // leaving "Add the company name" under a filled field reads
                  // like the form disagrees with what is on screen.
                  if (errors.brand && next.trim().length >= 2) {
                    setErrors((prev) => ({ ...prev, brand: undefined }))
                  }
                }}
                placeholder="Amazon, Swiggy, Croma…"
                list="known-brands"
                autoComplete="off"
                aria-invalid={Boolean(errors.brand)}
                aria-describedby={errors.brand ? 'brand-error' : undefined}
              />
            </div>
            <datalist id="known-brands">
              {BRAND_NAMES.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            {errors.brand && (
              <p className="field__error" id="brand-error">
                {errors.brand}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="code">Code {chip('code')}</label>
            <input
              id="code"
              name="code"
              className="mono-input"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="AMZN 4F2K 9QDX 71LP"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(errors.code)}
              aria-describedby={errors.code ? 'code-error' : undefined}
            />
            {errors.code ? (
              <p className="field__error" id="code-error">
                {errors.code}
              </p>
            ) : (
              <p className="field__hint">Spaces and dashes are fine — they get cleaned up.</p>
            )}
          </div>

          <div className={`field${scanDone && !pin ? ' field--attention' : ''}`}>
            <label htmlFor="pin">PIN {chip('pin')}</label>
            <input
              id="pin"
              name="pin"
              className="mono-input"
              value={pin}
              inputMode="text"
              onChange={(event) => setPin(event.target.value)}
              placeholder={scanDone && !pin ? 'Not read — check' : 'Optional'}
              autoComplete="off"
              aria-describedby="pin-hint"
            />
            <p className={`field__hint${scanDone && !pin ? ' field__hint--warn' : ''}`} id="pin-hint">
              {scanDone && !pin
                ? 'The scan found no PIN — type the number printed next to the code.'
                : 'Optional — the PIN printed next to the code.'}
            </p>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="value">Balance (₹) {chip('value')}</label>
              <input
                id="value"
                name="value"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="2500"
                aria-invalid={Boolean(errors.value)}
                aria-describedby={errors.value ? 'value-error' : undefined}
              />
              {errors.value && (
                <p className="field__error" id="value-error">
                  {errors.value}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="expiry">Expires on {chip('expiry')}</label>
              <div className={`date-wrap${expiry ? ' has-value' : ''}`}>
                <input
                  id="expiry"
                  name="expiry"
                  type="date"
                  value={expiry}
                  onChange={(event) => setExpiry(event.target.value)}
                  aria-invalid={Boolean(errors.expiry)}
                  aria-describedby={errors.expiry ? 'expiry-error' : undefined}
                />
                {!expiry && <span className="date-wrap__placeholder">Pick a date</span>}
              </div>
              {errors.expiry && (
                <p className="field__error" id="expiry-error">
                  {errors.expiry}
                </p>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="category">Shelf</label>
            <select
              id="category"
              name="category"
              value={category}
              onChange={(event) => {
                setCategoryTouched(true)
                setCategory(event.target.value as Category)
              }}
            >
              {CATEGORIES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="note">Note (optional)</label>
            <textarea
              id="note"
              name="note"
              rows={2}
              maxLength={140}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Where it came from, what you plan to spend it on…"
            />
          </div>

          <div className="dialog__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary">
              <PlusIcon size={16} />
              Add to vault
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
