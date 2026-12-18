import type { Category, GiftCard, ItemType } from '../types.ts'
import { CATEGORIES } from '../types.ts'
import { isoToday, makeId, money, normalizeCard, normalizeCode } from './cards.ts'
import { toPaise } from './money.ts'
import { BRANDS } from './brands.ts'

/**
 * Reading a pasted voucher list is the app's most important flow, so this
 * module stays deliberately paranoid: it never invents a PIN, amount or date,
 * keeps the code exactly as printed (leading zeroes included) and keeps a
 * separate normalised value only for duplicate matching.
 */

export type ImportStatus = 'ready' | 'review' | 'duplicate' | 'conflict' | 'skipped'

export type Draft = {
  id: string
  entryNo: number
  /** Source line the entry started on, so a review row can be found again. */
  line: number
  brand: string
  source: string
  category: Category
  itemType: ItemType
  /** Exactly as printed: punctuation, case and leading zeroes kept. */
  code: string
  /** Matching value only (uppercase, alphanumerics). Never displayed. */
  codeNormalized: string
  pin: string
  /** Original face value, before any spend. */
  value: number
  /** Money still on the card. */
  balance: number
  /** No amount was printed or readable. Kept apart from a genuine ₹0 voucher. */
  amountMissing?: boolean
  /** Exactly what was typed in the review field, so "0." and "1,250.7" survive. */
  amountText?: string
  expiry: string
  noExpiry: boolean
  notes: string
  status: ImportStatus
  /** The reader confirmed this row by hand, so its notes stop holding it back. */
  confirmed?: boolean
  problems: string[]
  matchId?: string
  /** Why a duplicate: the same list pasted twice, or a code the wallet already holds. */
  dupKind?: 'batch' | 'wallet'
  raw: string
}

export type Batch = {
  rows: Draft[]
  sourceLabel: string
  note: string
}

const empty = (): Draft => ({
  id: makeId(),
  entryNo: 0,
  line: 0,
  brand: '',
  source: '',
  category: 'Other',
  itemType: 'giftcard',
  code: '',
  codeNormalized: '',
  pin: '',
  value: 0,
  balance: 0,
  expiry: '',
  noExpiry: false,
  notes: '',
  status: 'ready',
  problems: [],
  raw: '',
})

type Field =
  | 'brand'
  | 'source'
  | 'code'
  | 'pin'
  | 'value'
  | 'balance'
  | 'expiry'
  | 'notes'
  | 'ignore'

const labelKey = (label: string) => label.toLowerCase().replace(/[^a-z0-9]/g, '')

const LABELS: Record<string, Field> = {
  brand: 'brand',
  brands: 'brand',
  brandname: 'brand',
  egiftcardnumber: 'code',
  egiftcardno: 'code',
  egiftcardcode: 'code',
  egiftcardpin: 'pin',
  evouchercode: 'code',
  evoucherpin: 'pin',
  redeemcode: 'code',
  voucherexpiry: 'expiry',
  giftcardvalue: 'value',
  gcvalue: 'value',
  pinno: 'pin',
  storename: 'brand',
  voucherbrand: 'brand',
  voucherpin: 'pin',
  giftcardpin: 'pin',
  cardpin: 'pin',
  gvpin: 'pin',
  gcpin: 'pin',
  gcnumber: 'code',
  gccode: 'code',
  cardno: 'code',
  giftcardno: 'code',
  voucheramount: 'value',
  vouchervalue: 'value',
  cardvalue: 'value',
  validthrough: 'expiry',
  expirationdate: 'expiry',
  expdate: 'expiry',
  merchant: 'brand',
  merchantname: 'brand',
  store: 'brand',
  shop: 'brand',
  company: 'brand',
  retailer: 'brand',
  vendorname: 'brand',
  source: 'source',
  vouchersource: 'source',
  platform: 'source',
  purchasedfrom: 'source',
  boughtfrom: 'source',
  app: 'source',
  issuedvia: 'source',
  code: 'code',
  vouchercode: 'code',
  giftcardcode: 'code',
  giftcardnumber: 'code',
  cardnumber: 'code',
  couponcode: 'code',
  vouchernumber: 'code',
  vouchernum: 'code',
  voucherno: 'code',
  gvcode: 'code',
  ecardnumber: 'code',
  redemptioncode: 'code',
  codevoucher: 'code',
  pin: 'pin',
  pincode: 'pin',
  pinnumber: 'pin',
  securitycode: 'pin',
  secretcode: 'pin',
  value: 'value',
  amount: 'value',
  facevalue: 'value',
  originalvalue: 'value',
  denomination: 'value',
  mrp: 'value',
  worth: 'value',
  giftvalue: 'value',
  balance: 'balance',
  remaining: 'balance',
  remainingbalance: 'balance',
  availablebalance: 'balance',
  left: 'balance',
  unusedbalance: 'balance',
  expiry: 'expiry',
  expirydate: 'expiry',
  expires: 'expiry',
  expireson: 'expiry',
  validtill: 'expiry',
  validuntil: 'expiry',
  validity: 'expiry',
  validupto: 'expiry',
  validthru: 'expiry',
  usedby: 'expiry',
  notes: 'notes',
  note: 'notes',
  description: 'notes',
  terms: 'notes',
  details: 'notes',
  orderid: 'ignore',
  ordernumber: 'ignore',
  orderno: 'ignore',
  transactionid: 'ignore',
  txnid: 'ignore',
  invoice: 'ignore',
  invoiceno: 'ignore',
  mobilenumber: 'ignore',
  phone: 'ignore',
  phonenumber: 'ignore',
  contact: 'ignore',
  support: 'ignore',
  supportnumber: 'ignore',
  helpline: 'ignore',
  customercare: 'ignore',
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

const pad = (value: number) => `${value}`.padStart(2, '0')

const monthOf = (token: string): number => {
  const key = token.slice(0, 3).toLowerCase()
  const index = MONTHS.indexOf(key)
  if (index >= 0) return index + 1
  return MONTHS.findIndex((month) => new RegExp(`^${month}`, 'i').test(token)) + 1
}

/** Full year from 2 or 4 digits, judged against today so 26 means 2026. */
const yearOf = (token: string, baseYear: number): number => {
  const number = Number(token)
  if (token.length >= 4) return number
  const century = Math.floor(baseYear / 100) * 100
  const guess = century + number
  return guess < baseYear - 5 ? guess + 100 : guess
}

const valid = (year: number, month: number, day: number) => {
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return false
  const probe = new Date(Date.UTC(year, month - 1, day))
  return probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day
}

const toIso = (year: number, month: number, day: number) =>
  valid(year, month, day) ? `${year}-${pad(month)}-${pad(day)}` : ''

export type ReadDate = { iso: string; ambiguous: string; noExpiry: boolean }

/**
 * Every date shape people paste, with an honest flag when the day/month order
 * could be read two ways (05/06/26). The raw text is returned for review.
 */
export function readDate(raw: string, today = new Date()): ReadDate | null {
  const text = raw.trim()
  if (!text) return null
  if (/^(no|none|nil|na|n\/a)\s*(expiry|expiration|exp\.?)?$/i.test(text) || /never\s*expire/i.test(text)) {
    return { iso: '', ambiguous: '', noExpiry: true }
  }
  const baseYear = today.getUTCFullYear()

  const isoMatch = text.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/)
  if (isoMatch) {
    const iso = toIso(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]))
    if (iso) return { iso, ambiguous: '', noExpiry: false }
  }

  const named = text.match(/\b(\d{1,2})[\s.-]*([A-Za-z]{3,9})[\s.,-]*(\d{2,4})?\b/)
  if (named) {
    const day = Number(named[1])
    const month = monthOf(named[2])
    const year = named[3] ? yearOf(named[3], baseYear) : baseYear
    const iso = toIso(year, month, day)
    if (iso) {
      return {
        iso,
        ambiguous: named[3] ? '' : `No year in “${text}” — read as ${iso.slice(0, 4)}`,
        noExpiry: false,
      }
    }
  }

  const monthFirst = text.match(/\b([A-Za-z]{3,9})[\s.-]+(\d{1,2})[\s.,-]+(\d{2,4})\b/)
  if (monthFirst) {
    const month = monthOf(monthFirst[1])
    const iso = toIso(yearOf(monthFirst[3], baseYear), month, Number(monthFirst[2]))
    if (iso) return { iso, ambiguous: '', noExpiry: false }
  }

  const numeric = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/)
  if (numeric) {
    const first = Number(numeric[1])
    const second = Number(numeric[2])
    const year = yearOf(numeric[3], baseYear)
    // Day first (British/Indian convention) unless the first number cannot be a day.
    const dayFirst = toIso(year, second, first)
    const monthFirstIso = toIso(year, first, second)
    if (first <= 12 && second <= 12 && dayFirst && monthFirstIso) {
      return {
        iso: dayFirst,
        // "06/06/27" reads the same either way; warning about it taught people to
        // ignore the warning on the dates that really are doubtful.
        ambiguous:
          first === second ? '' : `“${text}” could be ${dayFirst} or ${monthFirstIso} — read as day/month`,
        noExpiry: false,
      }
    }
    const iso = dayFirst || monthFirstIso
    if (iso) return { iso, ambiguous: '', noExpiry: false }
  }

  return null
}

/**
 * Reads an amount out of free text as rupees, the unit vouchers are printed in.
 * The vault stores paise; the conversion happens once, where a card is built.
 */
export function readMoney(raw: string): number {
  const match = raw.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i) ?? raw.match(/([\d,]+(?:\.\d{1,2})?)/)
  if (!match) return 0
  const value = Number(match[1].replace(/,/g, ''))
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : 0
}

/**
 * A letter stuck to the digits ("1,00O", "5O0", "2.5k") is not an amount we can
 * trust: the reader would quietly keep the digits and drop the letter, turning a
 * misread ₹100 into ₹10. Flag it for review instead of guessing O→0.
 */
export function amountLooksUncertain(raw: string | undefined): boolean {
  if (!raw) return false
  return /[0-9][0-9,.]*[A-Za-z]|[A-Za-z][0-9]/.test(raw)
}

const looksLikePhone = (code: string) => /^(?:\+?91)?[6-9]\d{9}$/.test(code.replace(/[\s-]/g, ''))
const looksLikeDate = (code: string) => /^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}$/.test(code)

/**
 * Keep what was printed. Only ordering and stray quote marks are removed, and
 * never an O→0 or I→1 swap: a voucher with a letter O is not a voucher with a zero.
 */
export function cleanCode(raw: string): string {
  return raw
    .replace(/^[\s"'`[(]+|[\s"'`\])]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const codeTokens = (line: string): string[] =>
  (line.match(/[A-Za-z0-9][A-Za-z0-9-]{5,31}/g) ?? []).filter((token) => {
    if (looksLikePhone(token) || looksLikeDate(token)) return false
    if (!/[A-Za-z]/.test(token) && token.length < 9) return false
    if (/^\d{6,}$/.test(token)) return false
    return true
  })

const brandNames = BRANDS.map(entry=>({entry,key:entry.name.toLowerCase()}))
const exactBrand = new Map(brandNames.slice().reverse().map(({entry,key})=>[key,entry]))
const categoryFor = (brand: string): Category => {
  const known = exactBrand.get(brand.trim().toLowerCase())
  if (known && CATEGORIES.includes(known.category)) return known.category
  const text = brand.toLowerCase()
  if (/zomato|swiggy|dominos|pizza|kfc|burger|food|restaurant|cafe|starbucks|blinkit|zepto|bigbasket|grofers/.test(text))
    return 'Food'
  if (/amazon|flipkart|myntra|ajio|nykaa|croma|meesho|tatacliq|shopping|mall|lifestyle|ikea/.test(text)) return 'Shopping'
  if (/make\s*my\s*trip|makemytrip|uber|ola|irctc|hotel|flight|travel|indigo|cleartrip/.test(text)) return 'Travel'
  if (/bookmyshow|pvr|inox|netflix|spotify|entertainment|movie|hotstar|zee5/.test(text)) return 'Entertainment'
  if (/steam|playstation|xbox|gaming|nintendo/.test(text)) return 'Gaming'
  if (/google|apple|microsoft|app store|play store|adobe/.test(text)) return 'Apps'
  if (/beauty|salon|nykaa|purplle|sugar|mamaearth/.test(text)) return 'Beauty'
  return 'Other'
}

const brandFromText = (text: string): string => {
  const lower = text.toLowerCase()
  const hit = brandNames.find(({key}) => lower.includes(key))?.entry
  return hit ? hit.name : ''
}

type Parsed = {
  brand?: string
  source?: string
  code?: string
  /** The code came from a "Code:" label, not a guessed token — it outranks guesses. */
  codeLabelled?: boolean
  pin?: string
  /** A "Pin" label was printed, whether or not its number could be read. */
  pinLabelSeen?: boolean
  ambiguousSecret?: boolean
  /** A label stood alone on its line; the value is the next line down. */
  pending?: Field
  pendingLabel?: string
  value?: number
  valueRaw?: string
  balance?: number
  balanceRaw?: string
  expiryRaw?: string
  notes?: string
  sawOrderId?: boolean
}

function applyLabel(fields: Parsed, label: string, rawValue: string) {
  const value = rawValue.trim()
  if (!value) return
  const key = labelKey(label)
  const field = LABELS[key]
  if (!field || field === 'ignore') {
    if (key.includes('order') || key.includes('transaction') || key.includes('invoice')) {
      fields.sawOrderId = true
    }
    return
  }
  switch (field) {
    case 'brand':
      if (!fields.brand) fields.brand = value.replace(/\s+/g, ' ')
      return
    case 'source':
      if (!fields.source) fields.source = value
      return
    case 'code':
      // A labelled code replaces an earlier guessed token ("Zomato voucher"
      // headings yield guesses; the Code: line is the truth).
      if (fields.codeLabelled && fields.code !== cleanCode(value)) fields.ambiguousSecret = true
      if (!fields.code || !fields.codeLabelled) {
        fields.code = cleanCode(value)
        fields.codeLabelled = true
      }
      return
    case 'pin':
      fields.pinLabelSeen = true
      // A BookMyShow PIN is fifteen digits, so the cap has to clear it: cutting
      // at twelve quietly turned 001234567890123 into a different PIN.
      if (fields.pin && fields.pin !== value.replace(/\s+/g, '')) fields.ambiguousSecret = true
      if (!fields.pin) fields.pin = value.replace(/\s+/g, '')
      return
    case 'value':
      if (!fields.valueRaw) {
        fields.valueRaw = value
        fields.value = readMoney(value)
      }
      return
    case 'balance':
      if (!fields.balanceRaw) {
        fields.balanceRaw = value
        fields.balance = readMoney(value)
      }
      return
    case 'expiry':
      if (!fields.expiryRaw) fields.expiryRaw = value
      return
    case 'notes':
      fields.notes = fields.notes ? `${fields.notes} · ${value}` : value
      return
    default:
      return
  }
}

const labelPattern = /^\s*([A-Za-z][A-Za-z ./&_-]{0,28}?)\s*(?::|=|\t|\s{2,}|–|—)\s*(.+)$/

/**
 * One line can hold several labelled fields ("Brand: Zomato Code: X PIN: 1234").
 * Find every known label and cut its value at the next known label, so pasted
 * single-line entries still read correctly.
 */
function parseLineInto(fields: Parsed, line: string): boolean {
  /* A label alone on its line ("Code", "Pin", "Expires on") owns the line under
     it. Without this the number below was harvested as an anonymous token and
     the PIN vanished while the row still read Ready. */
  const lone = line.trim().replace(/[\s:=\-–—.]+$/, '')
  const loneField = lone && /^[A-Za-z ._-]+$/.test(lone) ? LABELS[labelKey(lone)] : undefined
  if (loneField && loneField !== 'ignore') {
    if (loneField === 'pin') fields.pinLabelSeen = true
    fields.pending = loneField
    fields.pendingLabel = lone
    return true
  }

  const inline = /([A-Za-z][A-Za-z ./&_-]{0,28}?)\s*[:=]\s*/g
  const found: { label: string; from: number; to: number }[] = []
  let match: RegExpExecArray | null
  while ((match = inline.exec(line)) !== null) {
    if (LABELS[labelKey(match[1])]) {
      found.push({ label: match[1], from: match.index, to: match.index + match[0].length })
    } else {
      // An unknown words-before-colon must not swallow the real label that
      // follows it ("Zomato Code: X" — keep looking from one char later).
      inline.lastIndex = match.index + 1
    }
  }
  if (found.length > 0) {
    found.forEach((entry, index) => {
      const end = index + 1 < found.length ? found[index + 1].from : line.length
      const raw = line.slice(entry.to, end).trim().replace(/[|;,]+$/, '').trim()
      if (!raw && LABELS[labelKey(entry.label)]==='pin') fields.pinLabelSeen=true
      applyLabel(fields, entry.label, raw)
    })
    return true
  }

  const spaced = line.match(labelPattern)
  if (spaced && LABELS[labelKey(spaced[1])]) {
    applyLabel(fields, spaced[1], spaced[2])
    return true
  }

  // Printed lists often run the label straight into its value with one space:
  // "Code ZOMA1111AAAA", "PIN 4321", "Expires 31 Jan 2027". Read those as
  // labelled fields too, before the code guesser can take the merchant name.
  const bare = line.match(/^\s*([A-Za-z][A-Za-z ./&_-]{0,28}?)\s+(\S.*)$/)
  if (!bare) return false
  const field = LABELS[labelKey(bare[1])]
  if (!field) return false
  applyLabel(fields, bare[1], bare[2])
  return true
}

/**
 * True when the line is a labelled field of its own, so a label left empty on
 * the line above ("Amount:") must not swallow it as its value: that read
 * "Valid till: 31 Dec 2027" as ₹31 and sent a blank-amount row out as Ready.
 */
function lineIsLabelled(line: string): boolean {
  const lone = line.trim().replace(/[\s:=\-–—.]+$/, '')
  if (lone && /^[A-Za-z ._-]+$/.test(lone) && LABELS[labelKey(lone)]) return true
  const inline = /([A-Za-z][A-Za-z ./&_-]{0,28}?)\s*[:=]\s*/g
  let match: RegExpExecArray | null
  while ((match = inline.exec(line)) !== null) {
    if (LABELS[labelKey(match[1])]) return true
    inline.lastIndex = match.index + 1
  }
  const spaced = line.match(labelPattern)
  if (spaced && LABELS[labelKey(spaced[1])]) return true
  const bare = line.match(/^\s*([A-Za-z][A-Za-z ./&_-]{0,28}?)\s+(\S.*)$/)
  return Boolean(bare && LABELS[labelKey(bare[1])])
}

function harvest(fields: Parsed, line: string) {
  const amount = line.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i)
  if (amount && !fields.valueRaw) {
    fields.valueRaw = amount[0]
    fields.value = readMoney(amount[0])
  }
  if (!fields.expiryRaw) {
    const date = readDate(line)
    if (date && !date.noExpiry && date.iso) fields.expiryRaw = line.match(/\d[\w\s./-]{4,18}/)?.[0] ?? date.iso
  }
  if (!fields.code) {
    const token = codeTokens(line)[0]
    // A merchant on its own line ("Zomato") is a name, not a code: guessing it
    // made both vouchers in a two-voucher list carry the same code and the
    // second one read as a duplicate.
    const word = token?.toLowerCase()
    const brandWord =
      !!word &&
      (exactBrand.has(word) ||
        /^(?:voucher|card|gift|giftcard|code|pin|coupon|offer|valid|expiry|expires|balance|amount|value|total|paid|saved|discount|cashback)$/.test(
          word,
        ))
    if (token && !brandWord) fields.code = cleanCode(token)
  }
  if (!fields.brand) {
    const brand = brandFromText(line)
    if (brand) fields.brand = brand
  }
}

const NUMBERED = /^\s*(?:voucher|card|entry|gift\s*card)?\s*#?\s*(\d{1,3})\s*[.)\]:-]\s+/i
const HEADING = /^\s*(?:voucher|card|entry|gift\s*card)\s*#?\s*\d+\b/i
const RULE = /^\s*(?:[-=*_]\s*){3,}$/

function splitBlocks(lines: string[]): { line: number; text: string }[][] {
  const blocks: { line: number; text: string }[][] = []
  let current: { line: number; text: string }[] = []
  let fields: Parsed = {}

  const flush = () => {
    if (current.length > 0) blocks.push(current)
    current = []
    fields = {}
  }

  lines.forEach((rawLine, index) => {
    const line = rawLine.replace(/\u00a0/g, ' ').trimEnd()
    const trimmed = line.trim()
    if (!trimmed) {
      flush()
      return
    }
    if (RULE.test(line)) {
      flush()
      return
    }
    const startsNumbered = NUMBERED.test(line)
    const startsHeading = HEADING.test(line) && /voucher|card|entry/i.test(line)
    const isBrandLabel = /^\s*(brand(?: name)?|merchant(?: name)?|store(?: name)?|shop|company)\s*(?::|=|\t|\s{2,}|–|—)/i.test(line)
    const alreadyHasIdentity = Boolean(fields.brand)
    const repeatsCode = Boolean(fields.codeLabelled && /^\s*(?:(?:voucher|gift card|gc|gv)\s*)?(?:code|number|no)\s*[:=]/i.test(line))
    if (current.length > 0 && (startsNumbered || startsHeading || repeatsCode || (isBrandLabel && alreadyHasIdentity))) {
      flush()
    }
    current.push({ line: index + 1, text: line })
    parseLineInto(fields, line.replace(NUMBERED, ''))
  })
  flush()
  return blocks
}

function rowFromBlock(block: { line: number; text: string }[], entryNo: number, text: string): Draft | null {
  const draft = empty()
  draft.entryNo = entryNo
  draft.line = block[0]?.line ?? entryNo
  draft.raw = text.slice(0, 500)
  const fields: Parsed = {}

  for (const { text: rawLine } of block) {
    const line = rawLine.trim()
    if (!line) continue
    const withoutNumber = line.replace(NUMBERED, '')
    if (fields.pending) {
      // The value belongs to the label on the line above, not to the guesser.
      const label = fields.pendingLabel ?? ''
      fields.pending = undefined
      fields.pendingLabel = undefined
      if (!lineIsLabelled(withoutNumber)) {
        applyLabel(fields, label, withoutNumber)
        continue
      }
      // An empty label owns nothing; this line is a field in its own right.
    }
    if (!parseLineInto(fields, withoutNumber)) harvest(fields, withoutNumber)
  }

  const combined = block.map((entry) => entry.text).join(' · ')
  draft.brand = fields.brand?.trim() ?? ''
  draft.source = fields.source?.trim() ?? ''
  draft.code = fields.code ? cleanCode(fields.code) : ''
  draft.pin = fields.pin ?? ''
  draft.value = fields.value ?? 0
  draft.balance = fields.balance ?? fields.value ?? 0
  draft.notes = fields.notes ?? ''

  const date = fields.expiryRaw ? readDate(fields.expiryRaw) : null
  if (date?.noExpiry) {
    draft.noExpiry = true
    draft.expiry = ''
  } else if (date?.iso) {
    draft.expiry = date.iso
    if (date.ambiguous) draft.problems.push(date.ambiguous)
  } else if (fields.expiryRaw) {
    draft.problems.push(`Check the expiry date — “${fields.expiryRaw}” could not be read`)
  }

  if (!draft.brand) {
    const brand = brandFromText(combined)
    if (brand) draft.brand = brand
  }
  if (!draft.brand && fields.code) {
    draft.problems.push('Check the merchant name — none was found')
  }
  if (!draft.code) {
    draft.problems.push('Check the code — none was found')
  }

  if (draft.code) {
    draft.codeNormalized = normalizeCode(draft.code)
    if (!draft.codeNormalized) {
      draft.problems.push('Check the code — it has no letters or digits')
      draft.code = ''
    }
    draft.code = cleanCode(draft.code)
    if (draft.code) draft.codeNormalized = normalizeCode(draft.code)
  }

  if (draft.pin && !/^[A-Za-z0-9]{4,20}$/.test(draft.pin)) {
    draft.problems.push(`Check the PIN — “${draft.pin}” looks odd`)
  }

  if (!draft.brand) draft.brand = ''
  if (fields.valueRaw && fields.value === 0) {
    draft.problems.push(`Check the amount — “${fields.valueRaw}” could not be read`)
  }
  if (!draft.value && !draft.balance) {
    draft.amountMissing = true
    draft.problems.push('Check the amount — none was found')
  }
  const uncertain = [fields.balanceRaw, fields.valueRaw].find(amountLooksUncertain)
  if (uncertain && (draft.value > 0 || draft.balance > 0)) {
    draft.problems.push(`The amount “${uncertain}” was not certain — check it`)
  }

  draft.category = categoryFor(draft.brand)
  if (/magicpin/i.test(combined)) {
    draft.source = draft.source || 'Magicpin'
    draft.itemType = 'voucher'
  } else if (/voucher/i.test(combined)) {
    draft.itemType = 'voucher'
  }
  if (draft.itemType === 'giftcard' && /gift\s*card/i.test(combined)) draft.itemType = 'giftcard'

  if (fields.ambiguousSecret) draft.problems.push('Different codes or PINs in one voucher. Check the original message.')
  if (fields.pinLabelSeen && !draft.pin) {
    draft.problems.push('Check the PIN — the label is printed but its number was not read')
  }

  if (isChatter(fields, combined)) return null

  draft.status = draft.problems.length > 0 ? 'review' : 'ready'
  return draft
}

/**
 * Transaction headings, payment confirmations and advert banners are printed
 * around vouchers, not instead of them. A block with no merchant, no labelled
 * code and no voucher wording is chatter: keeping it produced a phantom card
 * whose "code" was the word "Payment" or a promo code worth the order total.
 */
const CHATTER =
  /(payment|paid|transaction|txn|order\s*(?:id|no|number|placed)|successfully|processed|debited|credited|thank\s*you|invoice|receipt|cashback|%\s*off|use\s*code|apply\s*code|promo\s*code|terms|tnc|valid\s*on\s*selected)/i
const VOUCHER_CUE = /(gift\s*(?:voucher|card)|voucher\s*worth|worth\s*(?:rs|₹|inr))/i

function isChatter(fields: Parsed, combined: string): boolean {
  if (fields.brand || fields.codeLabelled || fields.pinLabelSeen) return false
  if (VOUCHER_CUE.test(combined)) return false
  return CHATTER.test(combined)
}

function parseDelimited(text: string): Draft[] | null {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0)
  if (lines.length < 2) return null
  const delimiter = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : lines[0].includes('|') ? '|' : ','
  const header = splitRow(lines[0], delimiter).map((cell) => labelKey(cell))
  const known = header.filter((cell) => LABELS[cell])
  if (known.length < 2 || !known.some(k=>LABELS[k]==='code')) return null
  const rows: Draft[] = []
  const mapped = known.map(k=>LABELS[k]).filter(k=>k!=='ignore')
  const repeated=new Set(mapped).size!==mapped.length
  lines.slice(1).forEach((line, index) => {
    const cells = splitRow(line, delimiter)
    const fields: Parsed = {}
    header.forEach((label, column) => {
      const cell = cells[column] ?? ''
      if (cell) applyLabel(fields, label, cell)
    })
    const draft = empty()
    draft.entryNo = rows.length + 1
    draft.line = index + 2
    draft.raw = line.slice(0, 500)
    if(cells.length!==header.length) draft.problems.push('Columns do not match the header. Check the code and PIN.')
    if(repeated) draft.problems.push('Repeated column. Check the field mapping.')
    if(fields.pin && !/^[A-Za-z0-9]{4,20}$/.test(fields.pin)) draft.problems.push('Check the PIN format')
    if(amountLooksUncertain(fields.valueRaw)||amountLooksUncertain(fields.balanceRaw)) draft.problems.push('Check the amount')
    draft.brand = fields.brand?.trim() ?? ''
    draft.source = fields.source?.trim() ?? ''
    draft.code = fields.code ? cleanCode(fields.code) : ''
    draft.codeNormalized = draft.code ? normalizeCode(draft.code) : ''
    draft.pin = fields.pin ?? ''
    draft.value = fields.value ?? 0
    draft.balance = fields.balance ?? fields.value ?? 0
    draft.notes = fields.notes ?? ''
    const date = fields.expiryRaw ? readDate(fields.expiryRaw) : null
    if (date?.noExpiry) draft.noExpiry = true
    else if (date?.iso) {
      draft.expiry = date.iso
      if (date.ambiguous) draft.problems.push(date.ambiguous)
    }
    else if (fields.expiryRaw) draft.problems.push('Check the expiry date')
    if (!draft.codeNormalized) draft.problems.push('No voucher code found')
    if (!draft.brand) draft.problems.push('No merchant name found')
    if (!draft.value && !draft.balance) draft.problems.push('No amount found — set the value')
    if (!draft.value && !draft.balance) draft.amountMissing = true
    draft.category = categoryFor(draft.brand || fields.source || '')
    if (/magicpin/i.test(line)) draft.source = draft.source || 'Magicpin'
    if (/voucher/i.test(line)) draft.itemType = 'voucher'
    draft.status = draft.problems.length > 0 ? 'review' : 'ready'
    if (!draft.code && !draft.brand && !draft.value) return
    rows.push(draft)
  })
  return rows.length > 0 ? rows : null
}

function splitRow(line: string, delimiter: string): string[] {
  if (delimiter === ',') {
    const cells: string[] = []
    let cell = ''
    let quoted = false
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index]
      if (char === '"') {
        if (quoted && line[index + 1] === '"') {
          cell += '"'
          index += 1
        } else quoted = !quoted
      } else if (char === ',' && !quoted) {
        cells.push(cell.trim())
        cell = ''
      } else cell += char
    }
    cells.push(cell.trim())
    return cells
  }
  return line.split(delimiter).map((cell) => cell.trim())
}

/** Parse pasted or uploaded text into reviewable drafts. */
export function parseVoucherText(text: string): Batch {
  const source = text.replace(/^\uFEFF/,'').replace(/[\u200B\u200E\u200F]/g,'').replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ')
    // Only remove chat metadata before a known field. Leave free text and CSV untouched.
    .replace(/^(?:\[\d{1,2}[:.]\d{2}(?::\d{2})?(?:\s?[ap]m)?,\s*\d{1,4}[/.\-]\d{1,2}[/.\-]\d{1,4}\]\s*[^:\n]{1,50}:\s*)?(?:[•🎁🔑📅💳💰][ \t]*)?\*?([a-z][a-z ._-]{0,26}?)\*?[ \t]*:\*?[ \t]*/gimu,
      (prefix, name: string) => LABELS[labelKey(name)] ? name + ': ' : prefix)
  if (!source.trim()) return { rows: [], sourceLabel: 'empty', note: '' }

  // Split paired labels before flattening. Each column owns its PIN.
  const grid = /[^\S\n]{2,}|\t/.test(source) ? source.split('\n').map(line => line.trim().split(/\s{2,}|\t+/)) : []
  const twice = (re: RegExp) => grid.some(row => row.length === 2 && row.every(cell => re.test(cell)))
  if (twice(/^(?:voucher )?code\s*:?$/i)) {
    const pair = grid.filter(row => row.length === 2)
    const drafts = [0,1].flatMap(col => parseVoucherText(pair.map(row=>row[col]).join('\n')).rows)
      .filter(row=>row.code).map((row,i)=>({...row,entryNo:i+1}))
    if (drafts.length === 2 && drafts[0].codeNormalized !== drafts[1].codeNormalized) {
      return {rows:drafts,sourceLabel:'list',note:''}
    }
    if (drafts.length) return { rows:drafts.map(r=>({...r,problems:[...r.problems,'Check the second voucher']})),sourceLabel:'list',note:'Two columns detected. Check each code and PIN.' }
  }
  const table = parseDelimited(source)
  if (table) return { rows: table, sourceLabel: 'table', note: 'Read as a table with a header row.' }

  const lines = source.split('\n')
  // Without a header, suggest the common order but require a human check.
  const compact = lines.filter(l=>l.trim())
  if(compact.every(line=>/^[^|:=]+\|[^|:=]+\|[^|:=]*\|[^|:=]+(?:\|[^|:=]+)?$/.test(line))){
    const suggested=parseDelimited('Brand|Code|PIN|Amount|Expiry\n'+compact.map(l=>l.split('|').length===4?l+'|':l).join('\n'))
    if(suggested) return {rows:suggested.map(r=>({...r,status:'review' as const,problems:[...r.problems,'No column names. Verify Brand, Code, PIN, Amount and Expiry.']})),sourceLabel:'table',note:'Suggested column order only. Check each row before saving.'}
  }
  const blocks = splitBlocks(lines)
  const rows = blocks
    .filter((block) => block.some((entry) => entry.text.trim().length > 0))
    .map((block, index) => rowFromBlock(block, index + 1, block.map((entry) => entry.text).join('\n')))
    .filter((row): row is Draft => row !== null)

  const usable = rows.filter((row) => row.code || row.brand || row.value || row.pin)
  const expected = Number(source.match(/\bvoucher\s*\d+\s*\/\s*(\d+)/i)?.[1] ?? 0)
  if(expected > new Set(usable.map(row=>row.codeNormalized).filter(Boolean)).size && usable.length){
    const warning = 'Expected '+expected+' vouchers. Check for missing codes before saving.'
    usable[0].problems.push(warning)
    return {rows:usable,sourceLabel:'list',note:warning}
  }
  const dropped = rows.length - usable.length
  return {
    rows: usable,
    sourceLabel: 'list',
    note: dropped > 0 ? `${dropped} lines had nothing recognisable and were left out.` : '',
  }
}

/** Duplicate and conflict detection across the batch and the saved vault. */
export function classify(rows: Draft[], saved: GiftCard[]): Draft[] {
  const byCode = new Map<string, GiftCard>()
  for (const card of saved) {
    const key = card.code ? normalizeCode(card.code) : ''
    if (key && !byCode.has(key)) byCode.set(key, card)
  }
  const seen = new Map<string, Draft>()
  const conflicts=new Set<string>()
  const signatures=new Map<string,string>()
  for(const row of rows){
    if(row.status==='skipped'||!row.codeNormalized)continue
    const signature=JSON.stringify([row.pin,row.balance,row.brand.trim().toLowerCase(),row.expiry])
    const previous=signatures.get(row.codeNormalized)
    if(previous && previous!==signature)conflicts.add(row.codeNormalized)
    signatures.set(row.codeNormalized,signature)
  }

  return rows.map((row) => {
    if (row.status === 'skipped') return row
    const problems = [...row.problems]
    let status: ImportStatus = problems.length > 0 && !row.confirmed ? 'review' : 'ready'
    let matchId: string | undefined

    if (!row.code || !row.codeNormalized || !row.brand.trim()) {
      return { ...row, status: 'review', problems }
    }

    if(conflicts.has(row.codeNormalized)){
      return {...row,status:'conflict',problems:['Same code, different details. Skip the incorrect row or correct the code before saving.']}
    }
    const twin = seen.get(row.codeNormalized)
    if (twin) {
      return {
        ...row,
        status: 'duplicate',
        matchId: twin.id,
        dupKind: 'batch',
        problems: [`Same code as entry ${twin.entryNo} in this batch — one card is enough`],
      }
    }
    seen.set(row.codeNormalized, row)

    const existing = byCode.get(row.codeNormalized)
    if (existing) {
      matchId = existing.id
      const pinDiffers = (existing.pin || '') !== (row.pin || '')
      const savedBalance = existing.value || 0
      const listedBalance = toPaise(row.balance ?? row.value ?? 0)
      const balanceDiffers = Math.abs(savedBalance - listedBalance) > 0
      if (pinDiffers || balanceDiffers || existing.brand.trim().toLowerCase()!==row.brand.toLowerCase().trim() || Boolean(existing.expiry && row.expiry && existing.expiry!==row.expiry)) {
        const bits = [
          `Saved card: PIN ${existing.pin ? '••••' : 'none'}, balance ${money(savedBalance)}`,
          `This list: PIN ${row.pin ? '••••' : 'none'}, balance ${money(listedBalance)}`,
        ]
        return { ...row, status: 'conflict', matchId, problems: [...bits, 'Check which one is right, then edit the saved card'] }
      }
      return {
        ...row,
        status: 'duplicate',
        matchId,
        dupKind: 'wallet',
        problems: [`Already in wallet — its saved balance of ${money(savedBalance)} is kept`],
      }
    }

    if (row.expiry) {
      const today = isoToday()
      if (row.expiry >= '2000-01-01' && row.expiry < today) {
        problems.push(`Expired on ${row.expiry}`)
        status = 'review'
      }
    }

    return { ...row, status, matchId, problems }
  })
}

export const summarize = (rows: Draft[]) => ({
  ready: rows.filter((row) => row.status === 'ready').length,
  review: rows.filter((row) => row.status === 'review').length,
  /** A second copy of an entry earlier in this same paste. */
  dupBatch: rows.filter((row) => row.status === 'duplicate' && row.dupKind === 'batch').length,
  /** A copy of something already saved, which the save step leaves alone. */
  dupWallet: rows.filter((row) => row.status === 'duplicate' && row.dupKind !== 'batch').length,
  duplicate: rows.filter((row) => row.status === 'duplicate').length,
  conflict: rows.filter((row) => row.status === 'conflict').length,
  skipped: rows.filter((row) => row.status === 'skipped').length,
  total: rows.length,
  readyValue: rows
    .filter((row) => row.status === 'ready')
    .reduce((sum, row) => sum + (row.balance ?? row.value), 0),
})

/** Saved card for one reviewed draft. */
export function draftToCard(row: Draft, batchId: string): GiftCard {
  // Drafts carry printed rupees ("750"); the wallet stores integer paise.
  const original = toPaise(Math.max(row.value || 0, row.balance || 0))
  const balance = toPaise(row.balance ?? row.value ?? 0)
  return normalizeCard({
    id: makeId(),
    brand: row.brand.trim(),
    code: row.code,
    codeRaw: row.code,
    pin: row.pin,
    value: balance,
    originalValue: original,
    amountUnknown: Boolean(row.amountMissing) && balance === 0,
    // Already converted above: without this flag normalizeCard treats the value
    // as legacy rupees and multiplies it a second time (₹300 became ₹30,000).
    moneyUnit: 'paise',
    expiry: row.noExpiry ? '' : row.expiry,
    noExpiry: row.noExpiry,
    category: row.category,
    note: row.notes,
    image: null,
    status: 'active',
    addedAt: isoToday(),
    spends: [],
    itemType: row.itemType,
    tags: [],
    source: row.source,
    importBatch: batchId,
  })
}

/** Code as shown in lists: first two and last two kept, the rest masked. */
export function maskCode(code: string): string {
  const clean = code.trim()
  if (clean.length <= 4) return '••••'
  if (clean.length <= 7) return `${clean.slice(0, 1)}${'•'.repeat(clean.length - 2)}${clean.slice(-1)}`
  return `${clean.slice(0, 2)}${'•'.repeat(Math.min(6, clean.length - 4))}${clean.slice(-2)}`
}

export const EXAMPLE_TEXT = `Brand: Zomato
Source: Magicpin
Voucher code: ZOM-0912-7781
PIN: 0457
Amount: ₹500
Balance: ₹500
Valid till: 31 Dec 2030

Brand: Amazon
Gift card number: AMZ0 4471 9020 0013
PIN: 1122
Value: ₹1,000
Expiry: 14/02/30

2) Brand: Myntra
Code: MYNTR500X
Amount: 500
Notes: no PIN, redeemed at checkout

3) Brand: Cafe Coffee Day
Code: CCD0042
Amount: ₹200
Expiry: no expiry`
