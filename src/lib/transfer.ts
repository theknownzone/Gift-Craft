import type { GiftCard } from '../types.ts'
import { CATEGORIES } from '../types.ts'
import { isoIn, makeId, normalizeCard, normalizeCode } from './cards.ts'
import { deriveKey, openJson, randomSalt, sealJson } from './crypto.ts'
import { parseBackup } from './backup.ts'

const ITERATIONS = 210_000

/* ---------------------------------------------------------------- encrypted backup */

export type SealedBackup = {
  app: 'card-crate'
  kind: 'encrypted-backup'
  version: 2
  exportedAt: string
  salt: string
  iterations: number
  cipher: string
}

/** A backup file that needs the password to open, for keeping outside the phone. */
export async function makeEncryptedBackup(cards: GiftCard[], password: string): Promise<string> {
  const salt = randomSalt()
  const key = await deriveKey(password, salt, ITERATIONS)
  const payload: SealedBackup = {
    app: 'card-crate',
    kind: 'encrypted-backup',
    version: 2,
    exportedAt: new Date().toISOString(),
    salt,
    iterations: ITERATIONS,
    cipher: await sealJson({ cards }, key),
  }
  return JSON.stringify(payload, null, 2)
}

export function looksEncrypted(text: string): boolean {
  try {
    return (JSON.parse(text) as SealedBackup).kind === 'encrypted-backup'
  } catch {
    return false
  }
}

export async function parseEncryptedBackup(text: string, password: string): Promise<GiftCard[]> {
  const payload = JSON.parse(text) as SealedBackup
  if (payload.kind !== 'encrypted-backup' || !payload.cipher) {
    throw new Error('That file is not an encrypted Card Crate backup.')
  }
  const key = await deriveKey(password, payload.salt, payload.iterations)
  const data = await openJson<{ cards?: GiftCard[] }>(payload.cipher, key).catch(() => {
    throw new Error('That password does not open this backup.')
  })
  if (!Array.isArray(data.cards)) throw new Error('The backup has no cards in it.')
  return data.cards.map(normalizeCard)
}

/* ---------------------------------------------------------------- CSV import */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const pushField = () => {
    row.push(field)
    field = ''
  }
  const pushRow = () => {
    pushField()
    if (row.some((cell) => cell.trim() !== '')) rows.push(row)
    row = []
  }
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else quoted = false
      } else field += char
      continue
    }
    if (char === '"') quoted = true
    else if (char === ',') pushField()
    else if (char === '\n') pushRow()
    else if (char !== '\r') field += char
  }
  if (field || row.length) pushRow()
  return rows
}

export type CsvField = 'brand' | 'code' | 'pin' | 'value' | 'expiry' | 'category' | 'note'

export const CSV_FIELDS: { key: CsvField; label: string; required?: boolean }[] = [
  { key: 'brand', label: 'Brand', required: true },
  { key: 'code', label: 'Code', required: true },
  { key: 'pin', label: 'PIN' },
  { key: 'value', label: 'Balance' },
  { key: 'expiry', label: 'Expiry' },
  { key: 'category', label: 'Category' },
  { key: 'note', label: 'Note' },
]

export type CsvMapping = Partial<Record<CsvField, number>>

const HINTS: Record<CsvField, string[]> = {
  brand: ['brand', 'merchant', 'store', 'company', 'name'],
  code: ['code', 'voucher', 'card number', 'gift card', 'number'],
  pin: ['pin', 'cvv'],
  value: ['value', 'balance', 'amount', 'left'],
  expiry: ['expiry', 'expires', 'valid till', 'validity', 'date'],
  category: ['category', 'type'],
  note: ['note', 'notes', 'comment'],
}

/** Best guess at which column holds what, so most files need one glance. */
export function guessMapping(headers: string[]): CsvMapping {
  const mapping: CsvMapping = {}
  const lower = headers.map((header) => header.trim().toLowerCase())
  for (const field of Object.keys(HINTS) as CsvField[]) {
    const index = lower.findIndex((header) => HINTS[field].some((hint) => header.includes(hint)))
    if (index >= 0) mapping[field] = index
  }
  return mapping
}

function toAmount(raw: string): number {
  const clean = raw.replace(/[^0-9.]/g, '')
  const value = Number.parseFloat(clean)
  return Number.isFinite(value) ? Math.round(value) : 0
}

function toExpiry(raw: string): string {
  const value = raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const slash = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (slash) {
    const [, a, b, year] = slash
    const day = Number(a) <= 31 && Number(b) <= 12 ? a : b
    const month = Number(a) <= 31 && Number(b) <= 12 ? b : a
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  }
  const parsed = new Date(value)
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10)
  return isoIn(365)
}

export function mapCsvRows(rows: string[][], mapping: CsvMapping, startIndex = 1): GiftCard[] {
  if (mapping.brand === undefined || mapping.code === undefined) {
    throw new Error('Pick which column holds the brand and which holds the code.')
  }
  const cards: GiftCard[] = []
  for (const row of rows.slice(startIndex)) {
    const brand = (row[mapping.brand] ?? '').trim()
    const code = normalizeCode(row[mapping.code] ?? '')
    if (!brand || code.length < 3) continue
    const amount = mapping.value !== undefined ? toAmount(row[mapping.value] ?? '') : 0
    const categoryRaw = mapping.category !== undefined ? (row[mapping.category] ?? '').trim() : ''
    const category = CATEGORIES.find((entry) => entry.toLowerCase() === categoryRaw.toLowerCase()) ?? 'Other'
    cards.push(
      normalizeCard({
        id: makeId(),
        brand,
        code,
        pin: mapping.pin !== undefined ? (row[mapping.pin] ?? '').replace(/\D/g, '').slice(0, 12) : '',
        value: amount,
        originalValue: amount,
        expiry: mapping.expiry !== undefined ? toExpiry(row[mapping.expiry] ?? '') : isoIn(365),
        category,
        note: mapping.note !== undefined ? (row[mapping.note] ?? '').slice(0, 140) : '',
        image: null,
        status: 'active',
        addedAt: isoIn(0),
        spends: [],
      }),
    )
  }
  return cards
}

/** Accepts a Card Crate JSON backup or a CSV, so one import button covers both. */
export function parseAnyText(text: string, rows?: string[][], mapping?: CsvMapping): GiftCard[] {
  const trimmed = text.trim()
  if (trimmed.startsWith('{')) return parseBackup(trimmed)
  if (!rows) throw new Error('That file did not look like a backup or a table.')
  return mapCsvRows(rows, mapping ?? guessMapping(rows[0] ?? []))
}
