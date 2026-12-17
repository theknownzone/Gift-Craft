import type { GiftCard } from '../types.ts'
import { CATEGORIES } from '../types.ts'
import { isoIn, makeId, normalizeCard, normalizeCode } from './cards.ts'
import { deriveKey, openJson, randomSalt, sealJson } from './crypto.ts'
import { parseAmount } from './money.ts'
import { readDate } from './voucherImport.ts'
import { findBrand } from './brands.ts'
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
  category: ['category', 'type', 'shelf'],
  note: ['note', 'notes', 'comment'],
}

/** Best guess at which column holds what, so most files need one glance. */
export function guessMapping(headers: string[]): CsvMapping {
  const mapping: CsvMapping = {}
  const lower = headers.map((header) => header.trim().toLowerCase())
  for (const field of Object.keys(HINTS) as CsvField[]) {
    const candidates=lower.map((h,i)=>({h,i})).filter(({h})=>field!=='code'||!/(pin|cvv|amount|value|brand|date|expiry|balance|security)/.test(h))
    const match=candidates.find(({h})=>HINTS[field].includes(h))??candidates.find(({h})=>HINTS[field].some(hint=>h.includes(hint)))
    const index=match?.i??-1
    if (index >= 0) mapping[field] = index
  }
  return mapping
}

function toAmount(raw: string): number {
  return parseAmount(raw.replace(/^(?:INR|Rs\.?)\s*/i, '')) ?? 0
}

function toExpiry(raw:string){
  const date=readDate(raw.trim())
  return date?.iso??''
}

export function mapCsvRows(rows: string[][], mapping: CsvMapping, startIndex = 1): GiftCard[] {
  if (mapping.brand === undefined || mapping.code === undefined) {
    throw new Error('Pick which column holds the brand and which holds the code.')
  }
  // Older Card Crate exports wrote integer paise under this exact header.
  const oldExport = startIndex === 1 && rows[0]?.join(',') ===
    'Company,Code,PIN,Balance,Original,Spent,Expires,Shelf,Status,Note,Added'
  const cards: GiftCard[] = []
  for (const row of rows.slice(startIndex)) {
    const brand = (row[mapping.brand] ?? '').trim()
    const code = normalizeCode(row[mapping.code] ?? '')
    if (!brand || code.length < 3) continue
    const raw = mapping.value !== undefined ? row[mapping.value] ?? '' : ''
    const amount = oldExport && mapping.value === 3 && /^\d+$/.test(raw) ? Number(raw) : toAmount(raw)
    const categoryRaw = mapping.category !== undefined ? (row[mapping.category] ?? '').trim() : ''
    const category = CATEGORIES.find((entry) => entry.toLowerCase() === categoryRaw.toLowerCase()) ?? findBrand(brand)?.category ?? 'Other'
    cards.push(
      normalizeCard({
        id: makeId(),
        brand,
        code,
        pin: mapping.pin !== undefined ? (row[mapping.pin] ?? '').trim() : '',
        moneyUnit: 'paise',
        value: amount,
        originalValue: amount,
        expiry: mapping.expiry !== undefined ? toExpiry(row[mapping.expiry] ?? '') : '',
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
