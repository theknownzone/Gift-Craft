import { useMemo, useState } from 'react'
import type { GiftCard } from '../types'
import { CSV_FIELDS, guessMapping, mapCsvRows, type CsvField, type CsvMapping } from '../lib/transfer'

type Props = {
  rows: string[][]
  fileName: string
  onClose: () => void
  onImport: (cards: GiftCard[]) => void
}

/** Import from any spreadsheet: pick which column is which, then preview. */
export function CsvImport({ rows, fileName, onClose, onImport }: Props) {
  const headers = rows[0] ?? []
  const [mapping, setMapping] = useState<CsvMapping>(() => guessMapping(headers))
  const [skipHeader, setSkipHeader] = useState(true)

  const cards = useMemo(() => {
    try {
      return mapCsvRows(rows, mapping, skipHeader ? 1 : 0)
    } catch {
      return []
    }
  }, [rows, mapping, skipHeader])

  function setField(field: CsvField, value: string) {
    setMapping((current) => {
      const next = { ...current }
      if (value === '') delete next[field]
      else next[field] = Number(value)
      return next
    })
  }

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Import a spreadsheet" onMouseDown={onClose}>
      <div className="sheet__panel sheet__panel--form" onMouseDown={(event) => event.stopPropagation()}>
        <header className="sheet__head">
          <div>
            <p className="eyebrow">Import</p>
            <h2 className="sheet__title">{fileName}</h2>
          </div>
          <button type="button" className="link" onClick={onClose}>
            Cancel
          </button>
        </header>

        <p className="sheet__lead">
          {rows.length} rows read. Match each field to a column — Brand and Code are the only ones required.
        </p>

        <div className="map-grid">
          {CSV_FIELDS.map((field) => (
            <label className="field-wrap" key={field.key}>
              <span className="field-label">
                {field.label}
                {field.required ? ' *' : ''}
              </span>
              <select
                className="field field--select"
                value={mapping[field.key] ?? ''}
                onChange={(event) => setField(field.key, event.target.value)}
              >
                <option value="">— none —</option>
                {headers.map((header, index) => (
                  <option key={`${header}-${index}`} value={index}>
                    {header || `Column ${index + 1}`}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        <label className="check">
          <input type="checkbox" checked={skipHeader} onChange={(event) => setSkipHeader(event.target.checked)} />
          <span>First row is a header</span>
        </label>

        <div className="preview">
          <p className="field-label">Preview</p>
          {cards.length > 0 ? (
            <ul className="preview__list">
              {cards.slice(0, 4).map((card) => (
                <li key={`${card.brand}-${card.code}`}>
                  <strong>{card.brand}</strong> · {card.code} · {card.expiry}
                </li>
              ))}
            </ul>
          ) : (
            <p className="field-error">No readable rows yet — check the Brand and Code columns.</p>
          )}
          {cards.length > 4 && <p className="panel__hint">and {cards.length - 4} more</p>}
        </div>

        <div className="sheet__actions">
          <button
            type="button"
            className="btn btn--primary btn--grow"
            disabled={cards.length === 0}
            onClick={() => onImport(cards)}
          >
            Import {cards.length} {cards.length === 1 ? 'card' : 'cards'}
          </button>
        </div>
      </div>
    </div>
  )
}
