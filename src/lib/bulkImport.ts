import type { Category, GiftCard, ItemType } from '../types.ts'
import { CATEGORIES, ITEM_TYPE_KEYS } from '../types.ts'
import { isoIn, makeId, normalizeCard, normalizeCode } from './cards.ts'
import { extractCard, detectTopic } from './extract.ts'
import { parseCsv } from './transfer.ts'

/**
 * Bulk text import. The block format is what an assistant or a notes app writes
 * when you paste a screenshot at it:
 *
 *   BRAND: Amazon
 *   CODE: ABCD 1234 EFGH
 *   PIN: 4821
 *   VALUE: ₹1,000
 *   EXPIRY: 12 Dec 2027
 *
 * Blocks are separated by a blank line and keys are case-insensitive. Anything
 * that does not look like that is handed to the screenshot reader, which knows
 * codes, PINs, amounts and dates in messy prose. A value ending in "?" is taken
 * as a guess and flagged for review rather than trusted.
 */

export const IMPORT_KEYS = [
  'brand',
  'store',
  'type',
  'category',
  'code',
  'pin',
  'value',
  'balance',
  'expiry',
  'notes',
] as const

export type ImportKey = (typeof IMPORT_KEYS)[number]

export type ImportRow = {
  id: string
  brand: string
  store: string
  type: ItemType
  category: Category
  code: string
  pin: string
  value: number
  balance: number
  expiry: string
  notes: string
  /** Fields the text marked with "?" — shown in yellow until confirmed. */
  review: ImportKey[]
  source: 'keys' | 'json' | 'guess'
  duplicate: boolean
}

export type BulkParse = {
  rows: ImportRow[]
  /** Blocks that held no card at all (headers, chatty lines). */
  skipped: number
  format: 'keys' | 'json' | 'guess' | 'mixed' | 'empty'
}

const KEY_ALIASES: Record<string, ImportKey> = {
  brand: 'brand',
  merchant: 'brand',
  shop: 'brand',
  store: 'store',
  shopat: 'store',
  type: 'type',
  kind: 'type',
  category: 'category',
  cat: 'category',
  code: 'code',
  'cardcode': 'code',
  'giftcode': 'code',
  'vouchercode': 'code',
  pin: 'pin',
  cvv: 'pin',
  value: 'value',
  amount: 'value',
  worth: 'value',
  'giftvalue': 'value',
  balance: 'balance',
  left: 'balance',
  remaining: 'balance',
  expiry: 'expiry',
  expires: 'expiry',
  'expirydate': 'expiry',
  'validthrough': 'expiry',
  'validtill': 'expiry',
  'validthru': 'expiry',
  'validoit': 'expiry',
  date: 'expiry',
  notes: 'notes',
  note: 'notes',
  remarks: 'notes',
  comment: 'notes',
}

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
}

const TYPE_WORDS: { type: ItemType; words: string[] }[] = [
  { type: 'giftcard', words: ['gift card', 'giftcard', 'gift voucher', 'gv'] },
  { type: 'coupon', words: ['coupon', 'promo', 'promo code', 'discount'] },
  { type: 'voucher', words: ['voucher', 'evoucher', 'e voucher'] },
  { type: 'credit', words: ['store credit', 'credit', 'wallet'] },
  { type: 'loyalty', words: ['loyalty', 'points', 'rewards', 'membership'] },
  { type: 'warranty', words: ['warranty', 'guarantee'] },
  { type: 'subscription', words: ['subscription', 'plan', 'renewal'] },
]

function pad(value: number): string {
  return `${value}`.padStart(2, '0')
}

function fullYear(year: number): number {
  if (year >= 1000) return year
  return year >= 70 ? 1900 + year : 2000 + year
}

function isoOf(year: number, month: number, day: number): string {
  if (month < 1 || month > 12 || day < 1 || day > 31) return ''
  const date = new Date(year, month - 1, day)
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return ''
  return `${year}-${pad(month)}-${pad(day)}`
}

/** Every date shape people actually paste, as YYYY-MM-DD; '' when unreadable. */
export function parseAnyDate(raw: string): string {
  const text = raw
    .toLowerCase()
    .replace(/\b(valid|expiry|expires|expiring|exp|till|until|through|thru|on|by|date)\b/g, ' ')
    .replace(/[,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return ''

  const iso = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/)
  if (iso) return isoOf(Number(iso[1]), Number(iso[2]), Number(iso[3]))

  const dotted = text.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})\b/)
  if (dotted) {
    const a = Number(dotted[1])
    const b = Number(dotted[2])
    const year = fullYear(Number(dotted[3]))
    // 12/12/26 is day-first; 12/25/26 can only be month-first.
    const dayFirst = a > 12 || b <= 12
    return dayFirst ? isoOf(year, b, a) : isoOf(year, a, b)
  }

  const dayMonth = text.match(/\b(\d{1,2})\s+(?:of\s+)?([a-z]{3,9})\.?\s*(\d{2,4})?\b/)
  if (dayMonth && MONTHS[dayMonth[2]]) {
    const year = dayMonth[3] ? fullYear(Number(dayMonth[3])) : new Date().getFullYear()
    return isoOf(year, MONTHS[dayMonth[2]], Number(dayMonth[1]))
  }

  const monthDay = text.match(/\b([a-z]{3,9})\.?\s+(\d{1,2})(?!\d)\s*,?\s*(\d{4})?\b/)
  if (monthDay && MONTHS[monthDay[1]]) {
    const year = monthDay[3] ? fullYear(Number(monthDay[3])) : new Date().getFullYear()
    return isoOf(year, MONTHS[monthDay[1]], Number(monthDay[2]))
  }

  const monthYear = text.match(/\b([a-z]{3,9})\.?\s+(\d{4})\b/)
  if (monthYear && MONTHS[monthYear[1]]) {
    return isoOf(Number(monthYear[2]), MONTHS[monthYear[1]], 1)
  }

  return ''
}

/** ₹1,000 / Rs. 500 / INR 250 / 1.500,50 — rounds to whole units. */
export function parseAmount(raw: string): number {
  const cleaned = raw
    .replace(/[₹$€£]/g, ' ')
    .replace(/\b(rs|inr|rupees?|usd|eur|gbp|aed|only)\b\.?/gi, ' ')
    .replace(/[^0-9.,]/g, ' ')
    .trim()
  const first = cleaned.split(/\s+/)[0] ?? ''
  if (!first) return 0
  let normal = first
  if (normal.includes(',') && normal.includes('.')) {
    // The separator that comes last is the decimal one: 1.500,50 is 1500.50.
    normal =
      normal.lastIndexOf(',') > normal.lastIndexOf('.')
        ? normal.replace(/\./g, '').replace(',', '.')
        : normal.replace(/,/g, '')
  } else if (normal.includes(',')) {
    normal = /,\d{1,2}$/.test(normal) ? normal.replace(/\./g, '').replace(',', '.') : normal.replace(/,/g, '')
  }
  const value = Number.parseFloat(normal)
  return Number.isFinite(value) && value >= 0 ? value : 0
}

function parseType(raw: string): ItemType | null {
  const lower = raw.toLowerCase().trim()
  if (!lower) return null
  const exact = ITEM_TYPE_KEYS.find((key) => key === lower)
  if (exact) return exact
  const hit = TYPE_WORDS.find((entry) => entry.words.some((word) => lower.includes(word)))
  return hit ? hit.type : null
}

function parseCategory(raw: string): Category | null {
  const lower = raw.toLowerCase().trim()
  if (!lower) return null
  const exact = CATEGORIES.find((entry) => entry.toLowerCase() === lower)
  if (exact) return exact
  const mapped: [Category, string[]][] = [
    ['Food', ['food', 'restaurant', 'eat', 'dining', 'cafe', 'coffee', 'delivery']],
    ['Fashion', ['fashion', 'clothes', 'clothing', 'apparel', 'footwear', 'shoes', 'wear']],
    ['Groceries', ['grocer', 'grocery', 'kirana', 'supermarket', 'daily needs', 'vegetables']],
    ['Electronics', ['electronic', 'gadget', 'appliance', 'mobile', 'laptop', 'headphone']],
    ['Shopping', ['shop', 'retail', 'home', 'gift', 'marketplace']],
    ['Entertainment', ['entertainment', 'play', 'movie', 'cinema', 'game', 'experience']],
    ['Travel', ['travel', 'flight', 'hotel', 'trip', 'train']],
    ['Beauty', ['beauty', 'skin', 'cosmetic', 'salon', 'spa']],
    ['Gaming', ['gaming', 'console', 'steam']],
    ['Apps', ['app', 'software', 'subscription', 'music', 'streaming']],
  ]
  const hit = mapped.find(([, words]) => words.some((word) => lower.includes(word)))
  return hit ? hit[0] : null
}

const LINE_KEY = /^\s*([A-Za-z][A-Za-z ]{1,18}?)\s*[:=]\s*(.*)$/

function keyOf(label: string): ImportKey | null {
  const clean = label.toLowerCase().replace(/[^a-z]/g, '')
  return KEY_ALIASES[clean] ?? null
}

type Draft = {
  fields: Partial<Record<ImportKey, string>>
  review: Set<ImportKey>
  source: ImportRow['source']
}

function emptyDraft(source: ImportRow['source']): Draft {
  return { fields: {}, review: new Set(), source }
}

function readValue(draft: Draft, key: ImportKey, raw: string): void {
  let value = raw.trim()
  if (!value) return
  if (value.endsWith('?')) {
    draft.review.add(key)
    value = value.slice(0, -1).trim()
  }
  draft.fields[key] = value
}

/** Pulls the key lines out of one block; null when it holds none. */
function parseKeyBlock(block: string): Draft | null {
  const draft = emptyDraft('keys')
  let hits = 0
  for (const line of block.split(/\r?\n/)) {
    const match = line.match(LINE_KEY)
    if (!match) continue
    const key = keyOf(match[1])
    if (!key) continue
    hits += 1
    readValue(draft, key, match[2])
  }
  return hits > 0 ? draft : null
}

/** A block with a code but no labels: read it the way a screenshot is read. */
function parseLooseBlock(block: string): Draft | null {
  const result = extractCard(block)
  if (!result.code && !result.pin) return null
  const draft = emptyDraft('guess')
  const fields = draft.fields
  if (result.brand) fields.brand = result.brand.value
  else draft.review.add('brand')
  if (result.code) fields.code = result.code.value
  if (result.pin) fields.pin = result.pin.value
  if (result.value) fields.value = result.value.value
  if (result.expiry) fields.expiry = result.expiry.value
  if (result.category !== 'Other') fields.category = result.category
  if (!result.brand) draft.review.add('brand')
  if (!result.expiry) draft.review.add('expiry')
  return draft
}

function draftFromJson(entry: Record<string, unknown>): Draft | null {
  const draft = emptyDraft('json')
  for (const [rawKey, rawValue] of Object.entries(entry)) {
    const key = keyOf(rawKey) ?? (rawKey.toLowerCase() === 'name' ? 'brand' : null)
    if (!key) continue
    if (rawValue === null || rawValue === undefined) continue
    const value = typeof rawValue === 'object' ? JSON.stringify(rawValue) : String(rawValue)
    readValue(draft, key, value)
  }
  return Object.keys(draft.fields).length > 0 ? draft : null
}

function looksLikeJson(text: string): boolean {
  return text.startsWith('[') || text.startsWith('{')
}

/** A plain table whose header row names the fields; the mapping screen is for odd ones. */
function csvDrafts(text: string): Draft[] | null {
  const rows = parseCsv(text)
  if (rows.length < 2) return null
  const header = rows[0].map((cell) => keyOf(cell) ?? (cell.trim().toLowerCase() === 'name' ? 'brand' : null))
  if (!header.includes('code') || !header.includes('brand')) return null
  return rows
    .slice(1)
    .filter((cells) => cells.some((cell) => cell.trim()))
    .map((cells) => {
      const draft = emptyDraft('keys')
      header.forEach((key, index) => {
        if (key && cells[index]) readValue(draft, key, cells[index])
      })
      return draft
    })
}

function jsonDrafts(text: string): Draft[] | null {
  try {
    const parsed = JSON.parse(text) as unknown
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { cards?: unknown }).cards)
        ? ((parsed as { cards: unknown[] }).cards as unknown[])
        : null
    if (!list) return null
    return list
      .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === 'object')
      .map((entry) => draftFromJson(entry))
      .filter((draft): draft is Draft => Boolean(draft))
  } catch {
    return null
  }
}

let counter = 0

function toRow(draft: Draft, existing: Set<string>, seen: Set<string>): ImportRow | null {
  const fields = draft.fields
  const code = normalizeCode(fields.code ?? '')
  const brandRaw = (fields.brand ?? '').trim()
  const store = (fields.store ?? '').trim()
  const brand = brandRaw || store || (code ? 'Unknown brand' : '')
  if (!brand) return null
  const value = fields.value ? Math.round(parseAmount(fields.value)) : 0
  const balance = fields.balance ? Math.round(parseAmount(fields.balance)) : value
  const expiry = fields.expiry ? parseAnyDate(fields.expiry) : ''
  const type = (fields.type ? parseType(fields.type) : null) ?? 'giftcard'
  const category =
    (fields.category && parseCategory(fields.category)) ||
    detectTopic([brand, store, fields.notes ?? ''].join(' '), brandRaw || brand)
  const duplicate = Boolean(code) && (existing.has(code) || seen.has(code))
  if (code) seen.add(code)
  if (!code) draft.review.add('code')
  if (!expiry) draft.review.add('expiry')
  if (!brandRaw) draft.review.add('brand')

  counter += 1
  return {
    id: `row-${Date.now()}-${counter}`,
    brand,
    store,
    type,
    category,
    code,
    pin: (fields.pin ?? '').replace(/\D/g, '').slice(0, 12),
    value: Math.max(value, balance),
    balance,
    expiry,
    notes: (fields.notes ?? '').trim().slice(0, 240),
    review: [...draft.review],
    source: draft.source,
    duplicate,
  }
}

/** Reads a pasted list, a .txt, a .json or a .csv-as-text into reviewable rows. */
export function parseBulkText(raw: string, existingCodes: string[] = []): BulkParse {
  const text = raw.replace(/\r\n/g, '\n').trim()
  if (!text) return { rows: [], skipped: 0, format: 'empty' }

  const existing = new Set(existingCodes.map((code) => normalizeCode(code)).filter(Boolean))
  const seen = new Set<string>()
  let drafts: Draft[] = []
  let skipped = 0

  if (looksLikeJson(text)) {
    drafts = jsonDrafts(text) ?? []
  } else if (text.split('\n')[0].includes(',')) {
    drafts = csvDrafts(text) ?? []
  }

  if (drafts.length === 0) {
    const blocks = text.split(/\n\s*\n+/)
    for (const block of blocks) {
      if (!block.trim()) continue
      const keyed = parseKeyBlock(block)
      if (keyed) {
        drafts.push(keyed)
        continue
      }
      const loose = parseLooseBlock(block)
      if (loose) drafts.push(loose)
      else skipped += 1
    }
  }

  const rows = drafts
    .map((draft) => toRow(draft, existing, seen))
    .filter((row): row is ImportRow => Boolean(row))

  const formats = new Set(rows.map((row) => row.source))
  const format: BulkParse['format'] =
    formats.size === 0 ? 'empty' : formats.size > 1 ? 'mixed' : ([...formats][0] as BulkParse['format'])

  return { rows, skipped, format }
}

export function rowToCard(row: ImportRow): GiftCard {
  const value = Math.max(0, row.balance || row.value)
  const original = Math.max(row.value, value)
  const tags = [row.store, row.type === 'giftcard' ? '' : row.type].filter((tag): tag is string => Boolean(tag))
  return normalizeCard({
    id: makeId(),
    brand: row.brand.trim().slice(0, 40),
    code: normalizeCode(row.code),
    pin: row.pin,
    value,
    originalValue: original || value,
    expiry: row.expiry || isoIn(365),
    category: row.category,
    note: row.notes,
    image: null,
    status: value === 0 ? 'used' : 'active',
    addedAt: isoIn(0),
    spends: [],
    itemType: row.type,
    tags,
  })
}

export function cardsFromRows(rows: ImportRow[]): GiftCard[] {
  return rows.map(rowToCard)
}

export function importTotal(rows: ImportRow[]): number {
  return rows.reduce((sum, row) => sum + Math.max(0, row.balance || row.value), 0)
}
