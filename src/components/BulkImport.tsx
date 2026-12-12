import { useEffect, useMemo, useRef, useState } from 'react'
import type { Category, GiftCard, ItemType } from '../types'
import { CATEGORIES, ITEM_TYPE_KEYS } from '../types'
import {
  cardsFromRows,
  importTotal,
  parseBulkText,
  type BulkParse,
  type ImportKey,
  type ImportRow,
} from '../lib/bulkImport'
import { groupCode, money, normalizeCode } from '../lib/cards'
import { feedback } from '../lib/feedback'
import { BrandLogo } from './BrandLogo'
import { CloseIcon, UploadIcon } from './Icons'

type Props = {
  existingCodes: string[]
  onClose: () => void
  onImport: (cards: GiftCard[]) => void
}

const SAMPLE = `BRAND: Amazon
CODE: ABCD 1234 EFGH
PIN: 4821
VALUE: ₹1,000
EXPIRY: 12 Dec 2027
NOTES: birthday gift`

const REVIEW_LABEL: Partial<Record<ImportKey, string>> = {
  brand: 'Brand',
  code: 'Code',
  pin: 'PIN',
  value: 'Value',
  balance: 'Balance',
  expiry: 'Expiry',
  category: 'Category',
  notes: 'Notes',
}

function flagged(row: ImportRow, key: ImportKey): boolean {
  return row.review.includes(key)
}

export function BulkImport({ existingCodes, onClose, onImport }: Props) {
  const [step, setStep] = useState<'paste' | 'review'>('paste')
  const [text, setText] = useState('')
  const [rows, setRows] = useState<ImportRow[]>([])
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [skipped, setSkipped] = useState(0)
  const [format, setFormat] = useState<BulkParse['format']>('empty')
  const [error, setError] = useState('')
  const [flying, setFlying] = useState(false)
  const [fileName, setFileName] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const flyTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(flyTimer.current), [])

  const chosen = useMemo(() => rows.filter((row) => picked.has(row.id)), [rows, picked])
  const total = importTotal(chosen)
  const duplicates = rows.filter((row) => row.duplicate).length
  const reviewed = rows.reduce((count, row) => count + row.review.length, 0)

  function read(raw: string) {
    const parsed = parseBulkText(raw, existingCodes)
    if (parsed.rows.length === 0) {
      setError(
        raw.trim()
          ? 'No card came out of that text. Check that each block has a BRAND and a CODE.'
          : 'Paste a list first, or pick a .txt, .csv or .json file.',
      )
      return
    }
    setError('')
    setRows(parsed.rows)
    setSkipped(parsed.skipped)
    setFormat(parsed.format)
    setPicked(new Set(parsed.rows.filter((row) => !row.duplicate).map((row) => row.id)))
    setStep('review')
    feedback('tap')
  }

  async function onFile(file: File | undefined) {
    if (!file) return
    try {
      const raw = await file.text()
      setFileName(file.name)
      setText(raw)
      read(raw)
    } catch {
      setError('That file could not be read. Try pasting its text instead.')
    }
  }

  function patch(id: string, patch: Partial<ImportRow>) {
    setRows((list) =>
      list.map((row) => {
        if (row.id !== id) return row
        const next = { ...row, ...patch }
        if (patch.code !== undefined && row.duplicate) {
          next.duplicate = existingCodes.some((code) => normalizeCode(code) === normalizeCode(next.code))
        }
        return next
      }),
    )
  }

  function clearFlag(id: string, key: ImportKey) {
    setRows((list) =>
      list.map((row) => (row.id === id ? { ...row, review: row.review.filter((entry) => entry !== key) } : row)),
    )
  }

  function toggle(id: string) {
    setPicked((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    feedback('tap')
  }

  function toggleAll() {
    setPicked((current) => (current.size === rows.length ? new Set() : new Set(rows.map((row) => row.id))))
    feedback('tap')
  }

  function dropRow(id: string) {
    setRows((list) => list.filter((row) => row.id !== id))
    setPicked((current) => {
      const next = new Set(current)
      next.delete(id)
      return next
    })
  }

  function commit() {
    if (chosen.length === 0) return
    const cards = cardsFromRows(chosen)
    feedback('success')
    setFlying(true)
    window.clearTimeout(flyTimer.current)
    flyTimer.current = window.setTimeout(() => onImport(cards), 420)
  }

  return (
    <div className="overlay overlay--center" onMouseDown={onClose}>
      <section
        className={`bulk__sheet ${flying ? 'is-flying' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="bulk__head">
          <div>
            <p className="eyebrow">Arbitrary text in, sorted cards out</p>
            <h2 className="bulk__title" id="bulk-title">
              {step === 'paste' ? 'Paste a list' : 'Check before it lands'}
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close import">
            <CloseIcon />
          </button>
        </header>

        {step === 'paste' ? (
          <div className="bulk__paste">
            <p className="bulk__lede">
              Drop the block format below — <code>BRAND</code>, <code>CODE</code>, <code>PIN</code>,{' '}
              <code>VALUE</code>, <code>EXPIRY</code> — one block per card, blank line between. Loose prose works too;
              the reader hunts for codes, PINs, amounts and dates. A <code>?</code> at the end of a value marks a guess
              you want to check.
            </p>
            <textarea
              className="bulk__textarea"
              value={text}
              onChange={(event) => {
                setText(event.target.value)
                setError('')
              }}
              placeholder={SAMPLE}
              aria-label="Paste cards"
              rows={9}
              spellCheck={false}
            />
            <div className="bulk__pastebar">
              <button type="button" className="btn btn--ghost" onClick={() => fileRef.current?.click()}>
                <UploadIcon /> Pick a file
              </button>
              <span className="bulk__hint">{fileName || '.txt · .csv · .json · pasted text'}</span>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.csv,.json,text/plain,application/json"
                className="visually-hidden"
                onChange={(event) => void onFile(event.target.files?.[0])}
              />
            </div>
            {error && (
              <p className="bulk__error" role="alert">
                {error}
              </p>
            )}
            <div className="bulk__actions">
              <button type="button" className="btn btn--primary" onClick={() => read(text)}>
                Read the list
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setText(SAMPLE)
                  read(SAMPLE)
                }}
              >
                Use the example
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="bulk__summary">
              <span className="chip is-on">{rows.length} card{rows.length === 1 ? '' : 's'} found</span>
              <span className="chip">
                {format === 'keys' ? 'block format' : format === 'json' ? 'json' : format === 'mixed' ? 'mixed text' : 'read from prose'}
              </span>
              {duplicates > 0 && <span className="chip bulk__chip--warn">{duplicates} duplicate{duplicates === 1 ? '' : 's'}</span>}
              {reviewed > 0 && <span className="chip bulk__chip--review">{reviewed} to check</span>}
              {skipped > 0 && <span className="chip bulk__chip--muted">{skipped} line{skipped === 1 ? '' : 's'} skipped</span>}
            </div>

            <div className="bulk__list">
              {rows.map((row, index) => {
                const on = picked.has(row.id)
                return (
                  <article
                    className={`bulk__row ${on ? 'is-picked' : ''} ${row.duplicate ? 'is-dup' : ''}`}
                    key={row.id}
                    style={{ animationDelay: `${Math.min(index, 12) * 24}ms` }}
                  >
                    <label className="bulk__pick">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => toggle(row.id)}
                        aria-label={`Include ${row.brand || 'card'}`}
                      />
                      <span className="visually-hidden">Include</span>
                    </label>
                    <BrandLogo brand={row.brand || 'Other'} size={38} />
                    <div className="bulk__body">
                      <div className="bulk__grid">
                        <label className={`bulk__field ${flagged(row, 'brand') ? 'is-review' : ''}`}>
                          <span>Brand</span>
                          <input
                            value={row.brand}
                            onChange={(event) => patch(row.id, { brand: event.target.value })}
                            onBlur={() => clearFlag(row.id, 'brand')}
                          />
                        </label>
                        <label className={`bulk__field ${flagged(row, 'code') ? 'is-review' : ''}`}>
                          <span>Code</span>
                          <input
                            className="is-mono"
                            value={row.code}
                            inputMode="text"
                            autoComplete="off"
                            onChange={(event) => patch(row.id, { code: event.target.value })}
                            onBlur={() => clearFlag(row.id, 'code')}
                          />
                        </label>
                        <label className={`bulk__field ${flagged(row, 'pin') ? 'is-review' : ''}`}>
                          <span>PIN</span>
                          <input
                            className="is-mono"
                            value={row.pin}
                            inputMode="numeric"
                            autoComplete="off"
                            onChange={(event) => patch(row.id, { pin: event.target.value.replace(/\D/g, '').slice(0, 12) })}
                            onBlur={() => clearFlag(row.id, 'pin')}
                          />
                        </label>
                        <label className={`bulk__field ${flagged(row, 'value') ? 'is-review' : ''}`}>
                          <span>Value</span>
                          <input
                            className="is-mono is-num"
                            value={row.value || ''}
                            inputMode="numeric"
                            onChange={(event) => patch(row.id, { value: Number(event.target.value.replace(/\D/g, '')) || 0 })}
                            onBlur={() => clearFlag(row.id, 'value')}
                          />
                        </label>
                        <label className={`bulk__field ${flagged(row, 'balance') ? 'is-review' : ''}`}>
                          <span>Balance</span>
                          <input
                            className="is-mono is-num"
                            value={row.balance || ''}
                            inputMode="numeric"
                            onChange={(event) => patch(row.id, { balance: Number(event.target.value.replace(/\D/g, '')) || 0 })}
                            onBlur={() => clearFlag(row.id, 'balance')}
                          />
                        </label>
                        <label className={`bulk__field ${flagged(row, 'expiry') ? 'is-review' : ''}`}>
                          <span>Expires</span>
                          <input
                            type="date"
                            value={row.expiry}
                            onChange={(event) => patch(row.id, { expiry: event.target.value })}
                            onBlur={() => clearFlag(row.id, 'expiry')}
                          />
                        </label>
                        <label className={`bulk__field ${flagged(row, 'category') ? 'is-review' : ''}`}>
                          <span>Category</span>
                          <select
                            value={row.category}
                            onChange={(event) => patch(row.id, { category: event.target.value as Category })}
                          >
                            {CATEGORIES.map((category) => (
                              <option key={category} value={category}>
                                {category}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="bulk__field">
                          <span>Type</span>
                          <select
                            value={row.type}
                            onChange={(event) => patch(row.id, { type: event.target.value as ItemType })}
                          >
                            {ITEM_TYPE_KEYS.map((type) => (
                              <option key={type} value={type}>
                                {type}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <label className={`bulk__field bulk__field--wide ${flagged(row, 'notes') ? 'is-review' : ''}`}>
                        <span>Notes</span>
                        <input
                          value={row.notes}
                          onChange={(event) => patch(row.id, { notes: event.target.value })}
                          placeholder="Where it came from, who it is for"
                          onBlur={() => clearFlag(row.id, 'notes')}
                        />
                      </label>
                      <div className="bulk__meta">
                        <span className="bulk__grouped" title="Grouped for reading; copied without spaces">
                          {groupCode(row.code) || 'No code yet'}
                        </span>
                        {row.duplicate && (
                          <span className="bulk__tag bulk__tag--warn">Already in the vault — unticked</span>
                        )}
                        {row.review.length > 0 && (
                          <span className="bulk__tag bulk__tag--review">
                            Check {row.review.map((key) => REVIEW_LABEL[key] ?? key).join(', ')} — tap to accept
                          </span>
                        )}
                        {row.source === 'guess' && <span className="bulk__tag">read from prose</span>}
                        <button type="button" className="bulk__drop" onClick={() => dropRow(row.id)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            <footer className="bulk__foot">
              <button type="button" className="bulk__back" onClick={() => setStep('paste')}>
                ← Back to the text
              </button>
              <button type="button" className="bulk__link" onClick={toggleAll}>
                {picked.size === rows.length ? 'Untick all' : 'Tick all'}
              </button>
              <div className="bulk__count">
                <strong>{chosen.length}</strong> of {rows.length} · {money(total)}
              </div>
              <button type="button" className="btn btn--primary" onClick={commit} disabled={chosen.length === 0}>
                Import {chosen.length} card{chosen.length === 1 ? '' : 's'}
              </button>
            </footer>
          </>
        )}
      </section>
    </div>
  )
}
