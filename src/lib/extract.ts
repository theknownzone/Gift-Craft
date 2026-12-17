import type { Category } from '../types'
import { BRANDS } from './brands.ts'

export type Field = { value: string; confidence: number; suspect?: boolean; note?: string }

export type ScanResult = {
  text: string
  ocrConfidence: number
  brand: Field | null
  code: Field | null
  pin: Field | null
  value: Field | null
  expiry: Field | null
  txn: Field | null
  category: Category
  /** Labelled fields the reader could not trust; the review card flags them. */
  conflicts?: FieldConflict[]
  /** "Voucher 1/2" promised more cards than this page showed. */
  offscreen?: OffscreenHint
  /** The date line's pixels, shown beside the editable date in review. */
  expiryCrop?: string
  /** What the magnified re-reads of that line produced, oldest first. */
  expiryReads?: string[]
  /** True when the re-reads did not all agree on the date. */
  expiryDisagrees?: boolean
}

const DAY = 86_400_000

/** Local calendar date as YYYY-MM-DD — never shifted by the UTC offset. */
export function isoOf(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Two-digit years are common on cards: 27 means 2027, 99 means 1999. */
function fullYear(year: number): number {
  if (year >= 100) return year
  return year >= 70 ? 1900 + year : 2000 + year
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

/** Lowercase, punctuation flattened to single spaces — the shape we search in. */
export function flatten(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-z0-9&']+/g, ' ').replace(/\s+/g, ' ').trim()} `
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3
  const rows = a.length + 1
  const cols = b.length + 1
  let prev = Array.from({ length: cols }, (_, i) => i)
  let prevPrev: number[] = []
  for (let i = 1; i < rows; i++) {
    const next = [i]
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      next[j] = Math.min(prev[j] + 1, next[j - 1] + 1, prev[j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        next[j] = Math.min(next[j], prevPrev[j - 2] + 1)
      }
    }
    prevPrev = prev
    prev = next
  }
  return prev[cols - 1]
}

/**
 * Finds the brand a screenshot belongs to. Long aliases win ("amazon prime"
 * beats "amazon"), then fuzzy spelling takes over when OCR drops a letter.
 */
/** Words that mark an advertisement, a cashback banner or a transaction header
 *  rather than the voucher panel itself. */
const PROMO_CONTEXT =
  /(cashback|offer|discount|coupon|redeem\s*now|create\s*a\s*custom|sponsored|advert|flat\s*₹|%\s*off|save\s*₹|terms|tnc|reward|scratch)|(\buse\s*(?:code|promo))/i

/** "Use code SAVE20" is an advert, so the word after it is never a voucher code. */
const PROMO_CODE_CONTEXT = /\b(?:use|using|apply|enter)\s+(?:a\s+|this\s+|promo\s*)?(?:code|promo|voucher)?\s*[:#.\-]?\s*$/i

/** A line that belongs to the voucher itself: it carries the face value, the
 *  expiry or the code/PIN labels. */
const PANEL_CUE = /(voucher|gift\s*card|worth|code|pin\b|pincode|expir|valid\s*(?:till|upto)|₹)/i

/** Lines around `at` (the mention plus its neighbours), for context scoring. */
function linesAround(text: string, at: number, radius = 2): string {
  let from = at
  for (let step = 0; step < radius + 1 && from > 0; step += 1) {
    const before = text.lastIndexOf('\n', from - 2)
    if (before < 0) {
      from = 0
      break
    }
    from = before
  }
  let to = at
  for (let step = 0; step < radius + 1; step += 1) {
    const after = text.indexOf('\n', to + 1)
    if (after < 0) {
      to = text.length
      break
    }
    to = after
  }
  return text.slice(from, to)
}

/**
 * Finds the brand a screenshot belongs to. Long aliases win ("amazon prime"
 * beats "amazon"), then fuzzy spelling takes over when OCR drops a letter.
 * A name printed in the voucher panel beats one printed in an ad below it, so
 * a cashback banner for another merchant never renames the card.
 */
export function detectBrand(text: string): Field | null {
  const flat = flatten(text)
  let best: { name: string; score: number; confidence: number } | null = null

  for (const brand of BRANDS) {
    for (const alias of brand.aliases) {
      const needle = ` ${alias.replace(/[^a-z0-9&' ]+/g, ' ').replace(/\s+/g, ' ').trim()} `
      if (needle.trim().length < 3) continue
      const at = flat.indexOf(needle)
      if (at === -1) continue
      // Earlier mentions (a card header) count for a little more.
      const early = at < 120 ? 4 : at < 400 ? 2 : 0
      let score = needle.trim().length * 2 + (alias.includes(' ') ? 6 : 0) + early
      let confidence = clamp01(
        0.62 + Math.min(0.3, needle.trim().length * 0.025) + (alias.includes(' ') ? 0.04 : 0),
      )
      // The voucher panel wins; a promotion is context, never the merchant.
      const near = linesAround(text, at, 2)
      if (PANEL_CUE.test(near)) score += 12
      if (PROMO_CONTEXT.test(near)) {
        score -= 18
        confidence = Math.max(0.4, confidence - 0.18)
      }
      if (!best || score > best.score) {
        best = { name: brand.name, score, confidence }
      } else if (score === best.score) {
        // First mention wins a tie: the panel heading comes before the footer.
        continue
      }
    }
  }
  if (best) return { value: best.name, confidence: best.confidence }

  const tokens = flat.split(' ').filter((token) => token.length >= 6)
  for (const token of tokens) {
    for (const brand of BRANDS) {
      for (const alias of brand.aliases) {
        if (alias.includes(' ') || alias.length < 6) continue
        if (token[0] !== alias[0]) continue
        if (editDistance(token, alias) === 1) {
          return { value: brand.name, confidence: 0.55 }
        }
      }
    }
  }
  return null
}

const CODE_HINT = /(code|voucher|pin|gift\s*card|redeem|serial|claim)/i
const CODE_STOP = new Set([
  'code', 'voucher', 'pin', 'gift', 'card', 'claim', 'redeem', 'serial', 'balance',
  'valid', 'till', 'upto', 'expiry', 'expires', 'expire', 'worth', 'total', 'order',
  'delivery', 'number', 'ref', 'reference', 'invoice', 'amount', 'value', 'available',
])

function hasDigit(token: string): boolean {
  return /[0-9]/.test(token)
}

function isStopWord(token: string): boolean {
  return CODE_STOP.has(token.toLowerCase().replace(/[^a-z]/g, ''))
}


/**
 * A value the reader placed beside a field label, plus the span of text it came
 * from. This is the only binding used for a labelled code or PIN: whatever the
 * length heuristics think, the value under the label is the value of the field.
 */
type LabelClaim = { value: string; start: number; end: number; promo: boolean }

type Claims = {
  code: LabelClaim[]
  pin: LabelClaim[]
  codeLabels: number
  pinLabels: number
  /** Where each label sits in the page text, so a value printed further down the
   *  page can still be tied back to the label it belongs to. */
  codeAt: number[]
  pinAt: number[]
}

const CODE_LABEL =
  /(?<![a-z])(?:voucher\s*code|gift\s*card\s*(?:code|number)|coupon\s*code|serial\s*(?:no\.?|number)?|code)(?![\da-z])/gi

/** Words that sit where a value should be, so they are never taken for one. */
const CLAIM_STOP = new Set([
  'code', 'pin', 'pincode', 'voucher', 'copy', 'copied', 'redeem', 'details', 'no', 'number',
  'gift', 'card', 'here', 'below', 'above', 'tap', 'and', 'the', 'is', 'your', 'hidden',
])

const overlaps = (a0: number, a1: number, b0: number, b1: number) => a0 < b1 && b0 < a1

/** The run of tokens that starts at `from` and stays one value (gap <= 4). */
function joinRun(
  tokens: { text: string; at: number }[],
  from: number,
  offset: number,
): LabelClaim | null {
  const first = tokens[from]
  if (!first || CLAIM_STOP.has(first.text.toLowerCase())) return null
  if (tokens[from].at > 6) return null
  const parts = [first.text]
  let endAt = first.at + first.text.length
  for (let next = from + 1; next < tokens.length; next += 1) {
    const token = tokens[next].text
    const gap = tokens[next].at - endAt
    if (gap > 4) break
    if (CLAIM_STOP.has(token.toLowerCase())) break
    if (!hasDigit(token) && !/^[A-Z]{2,6}$/.test(token)) break
    if (parts.join('').length + token.length > 32) break
    parts.push(token)
    endAt = tokens[next].at + token.length
  }
  const value = parts.join('').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  if (value.length < 6) return null
  return { value, start: offset + first.at, end: offset + endAt, promo: false }
}

/** The value beside a label: same line first, then the line below it. */
function claimAfter(
  rows: { line: string; start: number }[],
  index: number,
  labelEnd: number,
  kind: 'code' | 'pin',
): LabelClaim | null {
  const row = rows[index]
  const rest = row.line.slice(labelEnd)
  if (kind === 'pin') {
    const run = rest.match(/^[\s:：.#=\-–]*(\d(?:[\s.\-]?\d){2,15})/)
    if (run) {
      const value = run[1].replace(/[^\d]/g, '')
      const lead = labelEnd + (run[0].lastIndexOf(run[1]) || 0)
      return { value, start: row.start + lead, end: row.start + lead + run[1].length, promo: false }
    }
  } else {
    const tokens = [...rest.matchAll(/[A-Za-z0-9][A-Za-z0-9_-]*/g)].map((match) => ({
      text: match[0],
      at: match.index ?? 0,
    }))
    const same = joinRun(tokens, 0, row.start + labelEnd)
    if (same) return same
  }
  // The value printed on the next line, in the label's own column.
  const column = row.line.indexOf(row.line.slice(labelEnd).trimStart()) === -1
    ? labelEnd
    : row.line.length - row.line.slice(labelEnd).trimStart().length
  for (let step = index + 1; step < Math.min(rows.length, index + 4); step += 1) {
    const line = rows[step].line
    if (!line.trim()) continue
    if (kind === 'pin') {
      const number = line.match(PIN_LINE)
      if (!number) continue
      const lead = line.indexOf(number[1])
      const value = number[1].replace(/[^\d]/g, '')
      if (Math.abs(lead - column) > 24 && step < index + 3) continue
      return { value, start: rows[step].start + lead, end: rows[step].start + lead + number[1].length, promo: false }
    }
    const tokens = [...line.matchAll(/[A-Za-z0-9][A-Za-z0-9_-]*/g)].map((match) => ({
      text: match[0],
      at: match.index ?? 0,
    }))
    const near = tokens.findIndex((token) => Math.abs(token.at - column) <= 24)
    const picked = joinRun(tokens, near === -1 ? 0 : near, rows[step].start)
    if (picked) return picked
    return null
  }
  return null
}

/** Every "Code" and "PIN" label on the page, each with the value beside it. */
function labelClaims(text: string): Claims {
  const claims: Claims = { code: [], pin: [], codeLabels: 0, pinLabels: 0, codeAt: [], pinAt: [] }
  const rows: { line: string; start: number }[] = []
  let offset = 0
  for (const line of text.split('\n')) {
    rows.push({ line, start: offset })
    offset += line.length + 1
  }

  rows.forEach((row, index) => {
    const promo = PROMO_CONTEXT.test(row.line)
    for (const match of row.line.matchAll(CODE_LABEL)) {
      const at = match.index ?? 0
      const before = row.line.slice(Math.max(0, at - 9), at)
      // "PIN code" is a PIN label and "Use code X" is a promotion, not a field.
      if (/\b(?:p\s*[i1l]\s*n|pin)\s*$/i.test(before)) continue
      if (/\b(?:use|using|apply|enter)\s*$/i.test(before)) continue
      claims.codeLabels += 1
      claims.codeAt.push(row.start + at)
      const value = claimAfter(rows, index, at + match[0].length, 'code')
      if (value) claims.code.push({ ...value, promo })
    }
    for (const match of row.line.matchAll(PIN_LABEL)) {
      claims.pinLabels += 1
      claims.pinAt.push(row.start + (match.index ?? 0))
      const value = claimAfter(rows, index, (match.index ?? 0) + match[0].length, 'pin')
      if (value && /\d{3,}/.test(value.value)) claims.pin.push({ ...value, promo })
    }
  })
  return claims
}

function claimSpans(claims: LabelClaim[]): { start: number; end: number }[] {
  return claims.map((claim) => ({ start: claim.start, end: claim.end }))
}

/**
 * Pulls the redeemable code out of OCR text. A value printed beside a "Code"
 * label is the code — a longer number beside "PIN" never outranks it. Without a
 * label, codes are long alphanumeric runs and dates, amounts and plain words are
 * rejected.
 */
export function detectCode(text: string): Field | null {
  const claims = labelClaims(text)
  const labelled = claims.code.find((claim) => !claim.promo && claim.value.length >= 6)
  if (labelled) return { value: labelled.value, confidence: 0.95 }
  const pinSpans = claims.codeLabels > 0 ? claimSpans(claims.pin) : []

  const candidates: { code: string; confidence: number }[] = []

  let lineStart = 0
  for (const line of text.split('\n')) {
    const lineOffset = lineStart
    lineStart += line.length + 1
    const tokens: { text: string; at: number }[] = []
    for (const match of line.matchAll(/[A-Za-z0-9][A-Za-z0-9-]*/g)) {
      tokens.push({ text: match[0], at: match.index ?? 0 })
    }
    for (let start = 0; start < tokens.length; start++) {
      const head = tokens[start].text
      if (head.length < 2 || isStopWord(head)) continue
      const headIsAcronym = /^[A-Z]{3,6}$/.test(head)
      const nextIsNumeric = Boolean(tokens[start + 1] && hasDigit(tokens[start + 1].text))
      if (!hasDigit(head) && !(headIsAcronym && nextIsNumeric)) continue

      const firstAt = tokens[start].at
      const parts = [head]
      let end = start
      for (let next = start + 1; next < tokens.length; next++) {
        const token = tokens[next].text
        const joined = parts.join('-')
        // A wide gap means the next number belongs to another column — two
        // vouchers printed side by side, not one voucher code.
        const gap = tokens[next].at - (tokens[end].at + tokens[end].text.length)
        if (gap > 4) break
        if (isStopWord(token) || joined.length + token.length > 32) break
        if (!hasDigit(token) && !/^[A-Z]{2,6}$/.test(token)) break
        parts.push(token)
        end = next
      }
      start = end

      const group = parts.join('-')
      const code = group.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
      if (code.length < 8 || code.length > 32) continue
      const letters = (code.match(/[A-Z]/g) ?? []).length
      const digits = (code.match(/[0-9]/g) ?? []).length
      const words = parts.filter((part) => /^[A-Za-z]{2,}$/.test(part)).length

      if (letters === 0 && digits < 12) continue
      if (letters > 0 && digits === 0) continue
      if (words > 3) continue

      const index = lineOffset + firstAt
      const spanEnd = lineOffset + tokens[end].at + tokens[end].text.length
      // The number under an explicit "PIN" label belongs to that field.
      if (pinSpans.some((span) => overlaps(index, spanEnd, span.start, span.end))) continue
      const before = text.slice(Math.max(0, index - 45), index)
      const after = text.slice(spanEnd, spanEnd + 25)
      let confidence = 0.4
      if (letters >= 2 && digits >= 2) confidence += 0.2
      if (code.length >= 10 && code.length <= 20) confidence += 0.12
      if (/^([A-Z0-9]{4}){2,}$/.test(code)) confidence += 0.12
      if (group.includes('-')) confidence += 0.05
      if (CODE_HINT.test(before) || CODE_HINT.test(after)) confidence += 0.22
      if (/^\d+$/.test(code)) confidence -= 0.08
      if (words > 1 && digits < 2) confidence -= 0.15
      if (/(order|ref|invoice|txn|transaction)\s*(no\.?|number|#|id)?\s*:?\s*$/i.test(before.trimEnd())) {
        confidence -= 0.3
      }
      if (PROMO_CODE_CONTEXT.test(before)) continue

      candidates.push({ code, confidence: clamp01(confidence) })
    }
  }

  candidates.sort((a, b) => b.confidence - a.confidence || b.code.length - a.code.length)
  const top = candidates[0]
  return top && top.confidence >= 0.5 ? { value: top.code, confidence: top.confidence } : null
}

const MONEY =
  /(?:₹|%|\$|rs\.?|inr)[ \t]*([0-9][0-9,]*(?:\.[0-9]{1,2})?)|([0-9][0-9,]*(?:\.[0-9]{1,2})?)[ \t]*(?:₹|%|rs\.?|inr)\b/gi
const MONEY_HINT = /(balance|available|worth|value|amount|left|total)/i
/** The face value printed on the voucher: what the code is worth. */
const FACE_VALUE =
  /(voucher\s*(?:worth|of|value)|gift\s*(?:voucher|card)\s*(?:worth|of)|face\s*value|denomination|coupon\s*value|worth)/i
/** A payment header or order summary: the money that moved, not what the code is worth. */
const TXN_TOTAL =
  /(total|paid|payment|order\s*(?:total|value|amount)|txn|transaction|to\s*pay|amount\s*paid|bill\s*amount|convenience)/i

/**
 * The money that moved on the order, never the value printed on a code.
 *
 * A Magicpin page states "₹1500 paid successfully" once above two ₹750
 * vouchers. Treating that header as a balance is how one screenshot became
 * ₹1500 + ₹750; ₹200 + ₹100 for two BookMyShow cards and a blank Amazon card
 * beside ₹3750 came from the same header being handed to the first voucher.
 */
const TXN_NOISE =
  /(paid|payment|successful|success\b|order\s*(?:id|no\.?|number|total|summary|value|amount)|subtotal|grand\s*total|total\s*paid|you\s*(?:paid|pay)|cashback|discount|saved|savings|reward|points|promo|offer|convenience|delivery|handling|shipping|\btax\b|gst|to\s*pay|bill\s*amount|amount\s*paid)/i

/**
 * True when this figure is order money rather than a voucher's face value. The
 * amount's own neighbourhood decides first, so "Gift voucher worth ₹100, saved
 * ₹50" keeps its ₹100; the whole line only breaks a tie.
 */
function noiseAmount(text: string, index: number, length: number): boolean {
  const lineStart = text.lastIndexOf('\n', index - 1) + 1
  const newline = text.indexOf('\n', index + length)
  const lineEnd = newline === -1 ? text.length : newline
  const before = text.slice(Math.max(lineStart, index - 60), index)
  const after = text.slice(index + length, Math.min(lineEnd, index + length + 30))
  const window = `${before} ${after}`
  if (FACE_VALUE.test(window)) return false
  if (TXN_NOISE.test(window)) return true
  if (/(balance|available|remaining|left)/i.test(window)) return false
  return TXN_NOISE.test(text.slice(lineStart, lineEnd))
}

export function detectValue(text: string, exclude: (string | null | undefined)[] = []): Field | null {
  const found: { amount: number; confidence: number }[] = []
  const skip = (amount: number) => exclude.includes(String(Math.round(amount)))

  for (const match of text.matchAll(MONEY)) {
    const raw = (match[1] ?? match[2] ?? '').replace(/,/g, '')
    const amount = Number(raw)
    if (!Number.isFinite(amount) || amount < 1 || amount > 500_000) continue
    if (skip(amount)) continue
    const index = match.index ?? 0
    // A payment header or an order total is not what the code is worth.
    if (noiseAmount(text, index, match[0].length)) continue
    const before = text.slice(Math.max(0, index - 45), index)
    const after = text.slice(index + match[0].length, index + match[0].length + 25)
    let confidence = 0.62
    if (MONEY_HINT.test(before) || MONEY_HINT.test(after)) confidence += 0.25
    if (Number.isInteger(amount)) confidence += 0.05
    // "Gift Voucher worth ₹100" beside a "₹200" payment header: the voucher's
    // face value is the balance, the header is what the order cost.
    if (FACE_VALUE.test(before) || FACE_VALUE.test(after)) confidence += 0.3
    if (TXN_TOTAL.test(before) || TXN_TOTAL.test(after)) confidence -= 0.3
    found.push({ amount, confidence: clamp01(confidence) })
  }

  // A big amount alone on its line ("2,500.00") is almost always the balance.
  for (const match of text.matchAll(/^[ \t]*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)[ \t]*$/gm)) {
    const amount = Number(match[1].replace(/,/g, ''))
    if (!Number.isFinite(amount) || amount < 10 || amount > 500_000) continue
    if (skip(amount)) continue
    const index = match.index ?? 0
    if (noiseAmount(text, index + match[0].indexOf(match[1]), match[1].length)) continue
    found.push({ amount, confidence: 0.55 })
  }

  // "Balance: 2500" with no currency symbol still counts.
  for (const match of text.matchAll(
    /(?:balance|available|left|worth|amount|value|total)[^0-9\n]{0,18}([0-9][0-9,]*(?:\.[0-9]{1,2})?)/gi,
  )) {
    const amount = Number(match[1].replace(/,/g, ''))
    if (!Number.isFinite(amount) || amount < 1 || amount > 500_000) continue
    if (skip(amount)) continue
    const index = match.index ?? 0
    if (noiseAmount(text, index + match[0].indexOf(match[1]), match[1].length)) continue
    found.push({ amount, confidence: 0.7 })
  }

  found.sort((a, b) => b.confidence - a.confidence || b.amount - a.amount)
  const top = found[0]
  return top ? { value: String(Math.round(top.amount)), confidence: top.confidence } : null
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const EXPIRY_HINT = /(expir|valid|till|upto|through|until|use by)/i

function monthFromName(name: string): number {
  const key = name.slice(0, 3).toLowerCase()
  const at = MONTHS.indexOf(key)
  return at === -1 ? 0 : at + 1
}

export function detectExpiry(rawText: string, now = Date.now()): Field | null {
  const found: { date: Date; confidence: number }[] = []

  // A date on the order's payment line ("Paid with UPI • 11 Dec 2026") is when
  // the money moved, never when the code lapses. Those lines are blanked rather
  // than dropped so every other index in the text stays put.
  const text = rawText
    .split('\n')
    .map((line) =>
      TXN_NOISE.test(line) && !FACE_VALUE.test(line) && !EXPIRY_HINT.test(line)
        ? ' '.repeat(line.length)
        : line,
    )
    .join('\n')

  function push(date: Date, hintNearby: boolean, exactDay: boolean, index = -1) {
    const time = date.getTime()
    if (Number.isNaN(time)) return
    // Preserve explicitly printed expiry dates even after they lapse.
    // Issued and payment dates must never create a new validity period.
    if (time < now - 2 * DAY && (index < 0 ||
      !/(?:expir(?:es|y|ation|ed)?|valid(?:ity)?|use by|till|until)\s*(?:date|on|by|till|thru|through|until|to)?[\s:.-]*$/i.test(text.slice(Math.max(0,index-44),index)))) return
    if (time > now + 12 * 365 * DAY) return
    let confidence = 0.5
    if (hintNearby) confidence += 0.3
    if (exactDay) confidence += 0.1
    found.push({ date, confidence: clamp01(confidence) })
  }

  function near(index: number): boolean {
    const window = text.slice(Math.max(0, index - 40), index + 40)
    return EXPIRY_HINT.test(window)
  }

  function safeDay(day: number): boolean {
    return day >= 1 && day <= 31
  }

  // 2027-02-28, 2027/02/28 and 2027.02.28 — how most apps print a validity.
  for (const match of text.matchAll(/\b(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\b/g)) {
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
    if (month < 1 || month > 12 || !safeDay(day)) continue
    push(new Date(year, month - 1, day), near(match.index ?? 0), true, match.index)
  }

  // 28/02/2027 and 28-02-27 — printed with either a full or a short year.
  for (const match of text.matchAll(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/g)) {
    const [day, month, year] = [Number(match[1]), Number(match[2]), fullYear(Number(match[3]))]
    if (month < 1 || month > 12 || !safeDay(day)) continue
    push(new Date(year, month - 1, day), near(match.index ?? 0), true, match.index)
  }

  const seen = new Set<string>()
  for (const match of text.matchAll(/\b(\d{1,2})[\/\-.](\d{4})\b/g)) {
    const month = Number(match[1])
    const year = Number(match[2])
    if (month < 1 || month > 12 || year < 2000 || year > 2045) continue
    const key = `${month}/${year}`
    if (seen.has(key)) continue
    seen.add(key)
    push(new Date(year, month, 0), near(match.index ?? 0), false)
  }

  // 02/27 — month and short year, only trusted next to an expiry hint.
  for (const match of text.matchAll(/\b(\d{1,2})[\/\-.](\d{2})\b/g)) {
    const month = Number(match[1])
    const year = fullYear(Number(match[2]))
    if (month < 1 || month > 12 || year < 2000 || year > 2045) continue
    if (!near(match.index ?? 0)) continue
    const key = `${month}/${year}`
    if (seen.has(key)) continue
    seen.add(key)
    push(new Date(year, month, 0), true, false)
  }

  for (const match of text.matchAll(
    /\b(\d{1,2})[\s\-./]*([A-Za-z]{3,9})[\s,.'-]*(\d{2,4})\b/g,
  )) {
    const month = monthFromName(match[2])
    if (!month) continue
    const day = Number(match[1])
    if (!safeDay(day)) continue
    push(new Date(fullYear(Number(match[3])), month - 1, day), near(match.index ?? 0), true, match.index)
  }

  for (const match of text.matchAll(/\b([A-Za-z]{3,9})[\s,.'-]*(\d{2,4})\b/g)) {
    const month = monthFromName(match[1])
    if (!month) continue
    const year = fullYear(Number(match[2]))
    if (year < 2000 || year > 2045) continue
    push(new Date(year, month, 0), near(match.index ?? 0), false)
  }

  found.sort((a, b) => b.confidence - a.confidence || a.date.getTime() - b.date.getTime())
  const top = found[0]
  return top ? { value: isoOf(top.date), confidence: top.confidence } : null
}

export function categoryFor(brand: string | null): Category {
  if (!brand) return 'Other'
  return BRANDS.find((entry) => entry.name === brand)?.category ?? 'Other'
}

/**
 * Unknown shops in a screenshot still land on the right shelf: the words an
 * app card carries ("top up", "battle pass", "play store") are enough to sort
 * it, so a hundred mixed screenshots do not all pile up under "Other".
 */
const TOPIC_RULES: { category: Category; words: RegExp }[] = [
  {
    category: 'Gaming',
    words: /(gaming|top\s?-?\s?up|diamonds?|v-?bucks|robux|battle\s?pass|game\s?pass|steam|xbox|nintendo|playstation|epic games|free\s?fire|bgmi|pubg|cod\s?points|razer|valorant)/gi,
  },
  {
    category: 'Apps',
    words: /(play\s?store|google play|app\s?store|itunes|subscription|premium\s?plan|in-?app|android app)/gi,
  },
  {
    category: 'Food',
    words: /(food|restaurant|pizza|burger|coffee|caf[eé]|kitchen|meal|delivery|grocer)/gi,
  },
  {
    category: 'Travel',
    words: /(flight|hotel|train|bus ticket|airlines?|cab|ride|booking|trip|stay|check-?in)/gi,
  },
  {
    category: 'Entertainment',
    words: /(movie|cinema|multiplex|stream|music|concert|show|ott)/gi,
  },
  {
    category: 'Beauty',
    words: /(beauty|salon|spa|skincare|makeup|cosmetic|fragrance)/gi,
  },
  {
    category: 'Shopping',
    words: /(shop|store|cart|order|mall|fashion|retail)/gi,
  },
]

/** The shelf a screenshot belongs on when no known brand was read from it. */
export function detectTopic(text: string, brand: string | null = null): Category {
  const known = categoryFor(brand)
  if (known !== 'Other') return known
  let best: Category = known
  let bestHits = 0
  for (const rule of TOPIC_RULES) {
    const hits = text.match(rule.words)?.length ?? 0
    if (hits > bestHits) {
      best = rule.category
      bestHits = hits
    }
  }
  return best
}

/**
 * "PIN", "PIN No.", "PIN Code", "Pincode", "Passcode", and the ways a reader
 * mangles the label: "PlN" (letter l), "P1N", "P.I.N.". Spaced and dotted
 * letters are allowed, letters around it are not.
 */
const PIN_LABEL =
  /(?<![a-z])(?:card\s*verification|cvv|passcode|secret\s*code|security\s*(?:code|pin)|p[\s._:|!]*[i1l|!ı][\s._:|!]*n(?:\s*(?:no\.?|number|code|cod))?)(?![\da-z])/gi

/** A line that holds a 4 to 8 digit number, allowing a short glyph the reader
 * picked up beside it (voucher pages print a copy icon next to the PIN). */
const PIN_ALONE = /^[^\d\s]{0,2}[\s₹:.\-]*(\d(?:[\s.\-]?\d){3,7})(?:[\s.]*[^\d\s]{1,4})?[\s.]*$/

/** 3 to 16 digits, grouped by spaces, dots or dashes ("4 8 2 1", "1234-5678"). */
const PIN_RUN = /^(\d(?:[\s.\-]?\d){2,15})/
const PIN_LINE = /^[\s₹:.\-#]*(\d(?:[\s.\-]?\d){2,15})(?:[\s.]*[^\d\s]{1,4})?[\s.]*$/
const PIN_AFTER_CODE = /[A-Za-z0-9]{6,}[\s:]+(\d(?:[\s.\-]?\d){2,5})$/

/**
 * Numbers on one line with the column each starts at. A voucher page can print
 * two cards side by side, and the reader then returns both values glued onto a
 * single line ("245381        @® 426361        eo") — matching by column keeps
 * each PIN under its own "Pin" label instead of failing to see either.
 *
 * Amounts (₹ / Rs / %) are marked so they are never picked as the PIN.
 */
function numbersAtColumns(raw: string): { value: string; column: number; money: boolean }[] {
  const out: { value: string; column: number; money: boolean }[] = []
  for (const match of raw.matchAll(/\d(?:[\s.\-]?\d){2,15}/g)) {
    const column = match.index ?? 0
    const before = raw.slice(Math.max(0, column - 4), column)
    out.push({ value: match[0], column, money: /[₹$%]|rs\.?\s*$|inr\s*$/i.test(before) })
  }
  return out
}

/** The number printed in the same column as the label, not the one beside it. */
function numberInColumn(raw: string, column: number): string | null {
  let best: { value: string; distance: number; money: boolean } | null = null
  for (const number of numbersAtColumns(raw)) {
    const distance = Math.abs(number.column - column)
    if (!best || distance < best.distance) best = { ...number, distance }
  }
  // Columns are measured in characters, so a few are lost to wide glyphs.
  if (!best || best.distance > 24 || best.money) return null
  return best.value
}

function pinDigits(raw: string): string | null {
  const digits = raw.replace(/[^0-9]/g, '')
  // Some vouchers (BookMyShow via MagicPin) print a 16-digit PIN under "Pin",
  // so a labelled value is trusted up to 16 digits.
  if (digits.length < 3 || digits.length > 16) return null
  return digits
}

/**
 * Many gift cards print a short PIN under the code. Only trust digits that sit
 * with a PIN label — on its line, right before it, or stacked in the value
 * column below it — never a bare number, which is usually the code itself.
 */
export function detectPin(text: string, code: Field | null = null): Field | null {
  const lines = text.split(/\r?\n/)
  const codeDigits = code?.value.replace(/\D/g, '') ?? null
  const found: Field[] = []

  function consider(raw: string, confidence: number, line: string): boolean {
    const digits = pinDigits(raw)
    if (!digits) return false
    if (codeDigits && digits === codeDigits) return false
    let score = confidence
    if (EXPIRY_HINT.test(line)) score -= 0.2
    if (MONEY_HINT.test(line)) score -= 0.2
    // 0.9 - 0.2 - 0.2 lands on 0.49999999999999994, a hair under the 0.5 floor,
    // so a PIN printed beside "worth" and an expiry was read as absent while the
    // row still said Ready. Score in hundredths so the label's own value survives.
    found.push({ value: digits, confidence: clamp01(Math.round(score * 100) / 100) })
    return true
  }

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    for (const label of line.matchAll(PIN_LABEL)) {
      const at = label.index ?? 0
      const tail = line.slice(at + label[0].length).replace(/^[^0-9]+/, '')

      // "PIN: 4821" and "PIN 1234 5678" — the value on the label's own line.
      const sameLine = tail.match(PIN_RUN)
      if (sameLine && consider(sameLine[1], 0.9, line)) continue

      // "4821 PIN" — value before the label.
      const before = line.slice(0, at).match(/(\d(?:[\s.\-]?\d){2,15})\s*$/)
      if (before && consider(before[1], 0.82, line)) continue

      // Label-only line, value in the column below (how Play Store and most
      // app cards are printed): look down a few lines, skipping blanks and the
      // code line itself.
      let step = 0
      for (let next = index + 1; next < lines.length && step < 4; next++) {
        const raw = lines[next].trim()
        if (!raw) continue
        step += 1
        // The value in this label's own column — which is how two vouchers
        // printed side by side keep their PINs apart. Measured on the untouched
        // line: trimming would shift the column the label was found at.
        const stacked = numberInColumn(lines[next], at)
        if (stacked && consider(stacked, 0.74 - (step - 1) * 0.1, raw)) break
        const sharing = raw.match(PIN_AFTER_CODE)
        if (sharing && consider(sharing[1], 0.6 - (step - 1) * 0.08, raw)) break
        if (/p[\s._:|]*[i1l|][\s._:|]*n/i.test(raw)) break
      }

      // Some cards print the value first and the label under it ("4821" then
      // "PIN"): the number on the line above is the PIN, never the code line.
      if (found.length === 0) {
        let back = index - 1
        for (let taken = 1; back >= 0 && taken <= 2; back--, taken++) {
          const raw = lines[back].trim()
          if (!raw) continue
          if (/\d{9,}/.test(raw)) break
          const above = raw.match(PIN_LINE)
          if (above && consider(above[1], 0.66 - (taken - 1) * 0.1, raw)) break
        }
      }
    }
  }

  // A card whose PIN label the reader lost entirely still has its PIN printed
  // as a short number alone on the line next to the code. Only used when the
  // label gave nothing back, and only within three lines of the code.
  if (found.length === 0 && codeDigits) {
    const codeLine = lines.findIndex((line) => line.replace(/\D/g, '').includes(codeDigits))
    if (codeLine !== -1) {
      for (let step = 1; step <= 3 && found.length === 0; step++) {
        for (const index of [codeLine + step, codeLine - step]) {
          const raw = (lines[index] ?? '').trim()
          if (!raw || /\d{9,}/.test(raw)) continue
          if (/[₹$%]|\brs\.?|\binr\b/i.test(raw)) continue
          const alone = raw.match(PIN_ALONE)
          if (alone && consider(alone[1], 0.52 - (step - 1) * 0.04, raw)) break
        }
      }
    }
  }

  found.sort((a, b) => b.confidence - a.confidence)
  const top = found[0]
  return top && top.confidence >= 0.5 ? top : null
}

/**
 * Some cards print the PIN straight after the code with no label, and OCR reads
 * the two as one long number ("6000 1704 1938 7040 4821"). A gift-card code is
 * 12 or 16 digits, so the digits past that are the PIN, not part of the code.
 */
function splitCodePin(code: Field | null): { code: Field | null; pin: Field | null } {
  if (!code || !/^\d+$/.test(code.value)) return { code, pin: null }
  const digits = code.value
  if (digits.length <= 16) return { code, pin: null }
  for (const head of [16, 12]) {
    const tail = digits.slice(head)
    if (tail.length >= 4 && tail.length <= 8) {
      return {
        code: { ...code, value: digits.slice(0, head) },
        pin: { value: tail, confidence: 0.62 },
      }
    }
  }
  return { code, pin: null }
}

/**
 * Voucher pages (MagicPin and the like) print "Txn ID: 319635151" at the top.
 * Keeping it makes a card traceable back to the order it came from.
 */
export function detectTxn(text: string): Field | null {
  const match = text.match(/\btx?n\s*(?:id|no\.?|number)?[\s:#-]*([A-Z0-9]{6,24})\b/i)
  if (!match) return null
  return { value: match[1].toUpperCase(), confidence: 0.8 }
}

/**
 * A labelled field whose value could not be trusted: the label is visible but
 * its own value is missing, unreadable, or contradicts what was saved. The
 * review card flags the field and shows the crop it was read from.
 */
export type FieldConflict = { field: 'code' | 'pin'; note: string; crop?: string }

/** "Voucher 1/2" promises two cards; this says only one panel was visible. */
export type OffscreenHint = { expected: number; found: number }

/** Values a label claimed that do not agree with what the card saved. */
function conflictsFor(text: string, code: Field | null, pin: Field | null): FieldConflict[] {
  const claims = labelClaims(text)
  if (claims.codeLabels === 0 && claims.pinLabels === 0) return []
  const conflicts: FieldConflict[] = []
  const clean = (value: string) => value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  const known = claims.code.find((claim) => !claim.promo)
  // A label can be separated from its value by a picture, a copy button or a
  // line break, so the value is read from the next line instead. A warning is
  // only honest when the value is nowhere near the label.
  const printedNear = (labelAt: number, value: string | undefined, stop: RegExp) => {
    if (!value) return false
    const rest = text.slice(labelAt, labelAt + 160)
    const cut = rest.slice(1).search(stop)
    const window = cut === -1 ? rest : rest.slice(0, cut + 1)
    return clean(window).includes(clean(value))
  }
  const nextCode = /\bcode\b/i
  const nextPin = /\bpin\b/i

  if (claims.codeLabels > 0) {
    if (!known) {
      const read = code && claims.codeAt.some((at) => printedNear(at, code.value, nextCode))
      if (!read) {
        conflicts.push({
          field: 'code',
          note: 'A “Code” label has no readable value beside it — check this row against the picture.',
        })
      }
    } else if (code && clean(known.value) !== clean(code.value)) {
      conflicts.push({
        field: 'code',
        note: `The value beside “Code” reads ${known.value}, but this row saved ${code.value}.`,
      })
    }
  }

  const pinClaim = claims.pin.find((claim) => !claim.promo)
  if (claims.pinLabels > 0) {
    if (!pinClaim) {
      const read = pin && claims.pinAt.some((at) => printedNear(at, pin.value, nextPin))
      if (!read) {
        conflicts.push({
          field: 'pin',
          note: 'A “PIN” label is visible but no number beside it could be read — compare with the picture.',
        })
      }
    } else if (code && clean(pinClaim.value) === clean(code.value)) {
      conflicts.push({
        field: 'pin',
        note: 'Code and PIN read as the same number, so one of them is wrong.',
      })
    } else if (!pin) {
      // The label and its number are both printed, so a row with no PIN is
      // incomplete however confident the rest of the panel looked.
      conflicts.push({
        field: 'pin',
        note: 'The “PIN” printed with this voucher was not read — type the 15 digits before saving.',
      })
    } else if (pin && clean(pinClaim.value) !== clean(pin.value)) {
      conflicts.push({
        field: 'pin',
        note: `The number beside “PIN” reads ${pinClaim.value}, but this row saved ${pin.value}.`,
      })
    }
  }
  return conflicts
}

export function extractCard(text: string, ocrConfidence = 0, now = Date.now()): ScanResult {
  const brand = detectBrand(text)
  const read = splitCodePin(detectCode(text))
  const code = read.code
  const pin = detectPin(text, code) ?? read.pin
  const conflicts = conflictsFor(text, code, pin)
  return {
    text,
    ocrConfidence,
    brand,
    code,
    pin,
    value: detectValue(text, [pin?.value, code?.value]),
    expiry: detectExpiry(text, now),
    txn: detectTxn(text),
    category: brand ? categoryFor(brand.value) : detectTopic(text),
    ...(conflicts.length ? { conflicts } : {}),
  }
}

/**
 * A voucher page can print two cards side by side ("Voucher 1/2"). The reader
 * puts both columns on the same lines, so the second "Code" label marks where
 * the right-hand voucher starts.
 */
function columnCut(text: string): number | null {
  let cut: number | null = null
  for (const line of text.split('\n')) {
    const labels = [...line.matchAll(/\b(?:code|pin|pincode)\b/gi)]
    if (labels.length < 2) continue
    // Two different labels on one line are a stacked row ("Code   Pin"), not
    // two columns; only the same word repeated means a side-by-side page.
    if (labels[0][0].toLowerCase() !== labels[1][0].toLowerCase()) continue
    const first = labels[0].index ?? 0
    const second = labels[1].index ?? 0
    if (second - first < 24) continue
    // Columns do not line up exactly, so cut in the middle of the gap.
    const middle = Math.floor((first + labels[0][0].length + second) / 2)
    if (cut === null || middle < cut) cut = middle
  }
  return cut
}

/** One OCR text line with where it sat on the page, in image pixels. */
export type TextLine = { text: string; x0: number; x1: number; y0?: number; y1?: number }

const hasCodeLabel = (line: string) => /\bc(?:ode|0de)\b|voucher\s*code/i.test(line)
const hasCodeShape = (line: string) => /[A-Z0-9]{6,}/i.test(line)

/**
 * Two vouchers printed side by side ("Voucher 1/2", Magicpin's screenshot). The
 * reader emits the two columns as separate line boxes, so geometry splits them
 * reliably — far more so than guessing from the text, which loses the second
 * voucher whenever the two "Code" labels do not land on one line.
 */
export function columnSplit(
  lines: TextLine[],
): { left: TextLine[]; right: TextLine[]; gutter: number } | null {
  if (lines.length < 6) return null
  const pageLeft = Math.min(...lines.map((line) => line.x0))
  const pageRight = Math.max(...lines.map((line) => line.x1))
  const pageWidth = pageRight - pageLeft
  if (pageWidth <= 0) return null
  const cut = pageLeft + pageWidth / 2
  const centre = (line: TextLine) => (line.x0 + line.x1) / 2

  const banners: TextLine[] = []
  const left: TextLine[] = []
  const right: TextLine[] = []
  for (const line of lines) {
    if (line.x1 - line.x0 > pageWidth * 0.7) {
      // A full-width heading ("Magicpin voucher") belongs to both columns.
      banners.push(line)
      continue
    }
    if (centre(line) < cut) left.push(line)
    else right.push(line)
  }
  if (left.length < 3 || right.length < 3) return null
  const gutter = Math.min(...right.map((line) => line.x0)) - Math.max(...left.map((line) => line.x1))
  // A phone screenshot's gutter is only ~2% of the page: a 3% floor rejected the
  // real Magicpin/BookMyShow pages, the text fallback then merged the order
  // header into the first voucher and the amounts came out wrong.
  if (gutter < Math.max(6, pageWidth * 0.008)) return null

  const reads = (side: TextLine[]) =>
    side.some((line) => hasCodeLabel(line.text)) && side.some((line) => hasCodeShape(line.text))
  if (!reads(left) || !reads(right)) return null

  const order = (side: TextLine[]) =>
    [...side].sort((a, b) => (a.y0 ?? 0) - (b.y0 ?? 0) || a.x0 - b.x0)
  return { left: [...banners, ...order(left)], right: [...banners, ...order(right)], gutter }
}

const sameCode = (a: ScanResult, b: ScanResult) => {
  const left = a.code?.value.replace(/\W/g, '').toUpperCase() ?? ''
  const right = b.code?.value.replace(/\W/g, '').toUpperCase() ?? ''
  return left.length > 0 && left === right
}

/**
 * Two vouchers stacked one above the other ("Voucher 1 of 2" over "2 of 2"), as
 * Magicpin prints them on a tall phone screenshot. Geometry gives the bands;
 * both have to carry their own code before the page is treated as two vouchers.
 */
export function rowSplit(lines: TextLine[]): { top: TextLine[]; bottom: TextLine[] } | null {
  const banded = lines.filter((line) => line.y0 !== undefined && line.y1 !== undefined)
  if (banded.length < 8) return null
  const bands = [...banded].sort((a, b) => (a.y0 ?? 0) - (b.y0 ?? 0))
  const reads = (side: TextLine[]) =>
    side.some((line) => hasCodeLabel(line.text)) && side.some((line) => hasCodeShape(line.text))

  let best: { cut: number; gap: number } | null = null
  let floor = bands[0].y1 ?? 0
  for (let index = 1; index < bands.length; index += 1) {
    const next = bands[index].y0 ?? 0
    const gap = next - floor
    const top = bands.filter((line) => (line.y1 ?? 0) <= floor + 0.5)
    const bottom = bands.slice(index)
    if (gap >= 16 && reads(top) && reads(bottom) && (!best || gap > best.gap)) {
      best = { cut: floor + gap / 2, gap }
    }
    floor = Math.max(floor, bands[index].y1 ?? 0)
  }
  if (!best) return null
  const order = (side: TextLine[]) =>
    [...side].sort((a, b) => (a.y0 ?? 0) - (b.y0 ?? 0) || a.x0 - b.x0)
  return { top: order(bands.filter((line) => (line.y1 ?? 0) <= best!.cut)), bottom: order(bands.filter((line) => (line.y0 ?? 0) >= best!.cut)) }
}

/**
 * The figure the order was paid with ("₹7500 paid successfully"). It is never a
 * voucher's balance, but it is the one strong hint a panel with its amount cut
 * off can be filled from.
 */
export function paidTotal(text: string): number | null {
  const found: number[] = []
  for (const match of text.matchAll(MONEY)) {
    const raw = (match[1] ?? match[2] ?? '').replace(/,/g, '')
    const amount = Number(raw)
    if (!Number.isFinite(amount) || amount < 10 || amount > 500_000) continue
    const index = match.index ?? 0
    const start = text.lastIndexOf('\n', index - 1) + 1
    const end = text.indexOf('\n', index + match[0].length)
    const line = text.slice(start, end === -1 ? text.length : end)
    // "₹7,500" and "paid successfully" are often printed on two lines; the
    // header is the pair, so the neighbouring line counts as its label.
    const after = text.slice(end === -1 ? text.length : end + 1).split('\n', 2).join(' ')
    const before = text.slice(0, start).split('\n').slice(-1).join(' ')
    const context = `${line} ${after} ${before}`
    if (TXN_NOISE.test(context) && !FACE_VALUE.test(line)) found.push(amount)
  }
  return found.length ? Math.max(...found) : null
}

/**
 * One panel lost its amount when the picture was cropped or the column cut ran
 * through the number. The order total says what each card costs when every card
 * on the page costs the same, so the missing figure is derived — and flagged, so
 * the crop is shown and the amount is never accepted silently.
 */
function fillDerivedValues(cards: ScanResult[], text: string): ScanResult[] {
  if (cards.length < 2) return cards
  const missing = cards.filter((card) => !card.value)
  const known = cards.filter((card) => card.value)
  if (missing.length === 0 || known.length === 0) return cards
  const total = paidTotal(text)
  if (!total) return cards
  const each = total / cards.length
  if (each < 1 || !Number.isInteger(each)) return cards
  const agrees = known.every((card) => Math.abs(Number(card.value?.value) - each) <= Math.max(1, each * 0.02))
  if (!agrees) return cards
  return cards.map((card) =>
    card.value
      ? card
      : {
          ...card,
          value: {
            value: String(each),
            confidence: 0.5,
            suspect: true,
            note: 'The amount is not printed on this panel; it matches the order total shared by the vouchers on the page.',
          },
        },
  )
}

/**
 * Each voucher's face value belongs to its own panel. On a page whose vouchers
 * sit one above the other the reader can hand every figure to the first panel,
 * so each card takes the nearest figure above its own code, inside the stretch
 * that begins after the previous voucher's code. With `replace` the panel's own
 * figure wins over a figure that crossed over from its neighbour; without it a
 * missing amount is filled and a value the geometry already read is kept.
 * Nothing is shared between panels, and a panel with no figure stays empty
 * rather than becoming ₹0.
 */
function assignPanelValues(cards: ScanResult[], text: string, replace = false): ScanResult[] {
  if (cards.length < 2) return cards
  if (!replace && cards.every((card) => card.value)) return cards
  const spots: { amount: number; index: number; length: number }[] = []
  for (const match of text.matchAll(MONEY)) {
    const amount = Number((match[1] ?? match[2] ?? '').replace(/,/g, ''))
    if (!Number.isFinite(amount) || amount < 1 || amount > 500_000) continue
    spots.push({ amount, index: match.index ?? 0, length: match[0].length })
  }
  if (spots.length === 0) return cards

  const upper = text.toUpperCase()
  const codeAt: number[] = []
  let cursor = 0
  for (const card of cards) {
    const code = card.code?.value ?? ''
    if (!code) {
      codeAt.push(-1)
      continue
    }
    let found = text.indexOf(code, cursor)
    if (found === -1) found = upper.indexOf(code.toUpperCase(), cursor)
    codeAt.push(found)
    if (found !== -1) cursor = found + code.length
  }

  const ownSpot = (index: number) => {
    const here = codeAt[index]
    if (here === -1) return null
    const floor = index === 0 || codeAt[index - 1] === -1 ? 0 : codeAt[index - 1]
    const above = spots.filter(
      (spot) => spot.index >= floor && spot.index < here && !noiseAmount(text, spot.index, spot.length),
    )
    return above.length ? above[above.length - 1] : null
  }

  const claimed = new Set<number>()
  const spotsTaken = cards.map((_, index) => ownSpot(index)?.amount)
  return cards.map((card, index) => {
    const pick = ownSpot(index)
    if (!pick) {
      // A figure that is another panel's own amount belongs to that panel: the
      // sibling read it, so this one is empty and must go to review.
      const borrowed =
        replace && card.value && spotsTaken.some((amount, at) => at !== index && amount !== undefined && Math.round(amount) === Number(card.value?.value))
      if (!borrowed) return card
      return { ...card, value: null }
    }
    if (card.value) {
      if (Math.round(pick.amount) === Number(card.value.value)) {
        claimed.add(pick.index)
        return card
      }
      return replace ? { ...card, value: panelField(pick.amount) } : card
    }
    if (claimed.has(pick.index)) return card
    claimed.add(pick.index)
    return { ...card, value: panelField(pick.amount) }
  })
}

const panelField = (amount: number): Field => ({
  value: String(Math.round(amount)),
  confidence: 0.68,
  note: 'Read from this voucher’s own panel, above its code.',
})

/** The top line of the block that owns the code label at `anchor`. */
function panelTop(rows: { line: string; start: number }[], anchor: number): number {
  const index = rows.findIndex((row) => anchor >= row.start && anchor <= row.start + row.line.length)
  if (index <= 0) return 0
  let top = index
  for (let step = index - 1; step >= 0 && index - step <= 6; step -= 1) {
    const line = rows[step].line
    const text = line.trim()
    if (!text) break
    // A label, a bare code/PIN value or a payment line closes the panel above it.
    if (line.match(CODE_LABEL) || line.match(PIN_LABEL)) break
    if (PIN_LINE.test(line) || /^[A-Z0-9][A-Z0-9 -]{5,}$/.test(text)) break
    if (TXN_NOISE.test(line) && !FACE_VALUE.test(line)) break
    top = step
  }
  return rows[top].start
}

/**
 * When the reader returns one column after the other (rather than interleaved),
 * every "Code" label still starts a voucher. Cutting at those labels recovers
 * the second voucher without inventing anything for the first.
 *
 * The cut is taken at the top of the block the label sits in, not at the label:
 * merchant, face value and expiry are printed ABOVE their code, so a cut at the
 * label hands the second voucher's heading and expiry to the first and leaves
 * the second without a date. "Use code X" promotions never open a block, so an
 * advert cannot become a voucher of its own.
 */
function labelSegments(text: string): string[] | null {
  const rows: { line: string; start: number }[] = []
  let offset = 0
  for (const line of text.split('\n')) {
    rows.push({ line, start: offset })
    offset += line.length + 1
  }
  const claims = labelClaims(text)
  const anchors = [...new Set(claims.codeAt)].sort((a, b) => a - b)
  if (anchors.length < 2) return null
  const starts: number[] = []
  anchors.forEach((anchor, index) => {
    const start = index === 0 ? 0 : panelTop(rows, anchor)
    if (!starts.length || start > starts[starts.length - 1]) starts.push(start)
  })
  if (starts.length < 2) return null
  return starts.map((from, index) =>
    text.slice(from, index === starts.length - 1 ? text.length : starts[index + 1]),
  )
}

/**
 * Every card on a page: one screenshot can hold two vouchers side by side, and
 * each column is read on its own so both codes and PINs are kept.
 */
export function extractCards(text: string, ocrConfidence = 1, lines?: TextLine[]): ScanResult[] {
  const finish = (results: ScanResult[]): ScanResult[] => {
    const kept: ScanResult[] = []
    for (const result of results) {
      if (result.code && kept.some((seen) => sameCode(seen, result))) continue
      kept.push(result)
    }
    if (kept.length === 0) return [extractCard(text, ocrConfidence)]
    // A page that says "Voucher 1/2" holds a second voucher even when only one
    // panel made it into the picture. Say that a voucher may be offscreen and
    // let the person add the next screenshot; never invent the second code.
    const pair = text.match(/\bvoucher\s*\d{1,2}\s*(?:\/|of|out\s*of)\s*(\d{1,2})\b/i)
    const count = text.match(/\b(\d{1,2})\s*vouchers?\s*(?:in\s*this|here|total)\b/i)
    const expected = Number(pair?.[1] ?? count?.[1] ?? 0)
    if (expected > kept.length && expected <= 20) {
      kept[0] = { ...kept[0], offscreen: { expected, found: kept.length } }
    }
    // A stacked page cuts the merchant heading into the first panel only; the
    // heading on the page is the merchant for every voucher bought there.
    const pageBrand = detectBrand(text)
    if (!pageBrand || pageBrand.confidence < 0.55) return kept
    return kept.map((card) =>
      card.brand
        ? card
        : { ...card, brand: { ...pageBrand, note: 'Merchant read from the page heading.' } },
    )
  }

  const settle = (results: ScanResult[], replacePanels = false): ScanResult[] =>
    finish(fillDerivedValues(assignPanelValues(results, text, replacePanels), text))

  // A "₹7,500 paid successfully" footer sits under the panels, so a row split
  // hands it to the bottom voucher as if it were that voucher's own text. Order
  // chatter is sorted out of the geometry first, exactly as amounts already are.
  const cardLines = (lines ?? []).filter((line) => !TXN_NOISE.test(line.text) || FACE_VALUE.test(line.text))
  if (lines?.length) {
    const split = columnSplit(cardLines)
    if (split) {
      const first = extractCard(split.left.map((line) => line.text).join('\n'), ocrConfidence)
      const second = extractCard(split.right.map((line) => line.text).join('\n'), ocrConfidence)
      if (first.code && second.code) return settle([first, second])
      // One half without a code means the page is not really two vouchers.
      return finish([extractCard(text, ocrConfidence)])
    }
    // Two vouchers printed one above the other rather than side by side.
    const rows = rowSplit(lines)
    if (rows) {
      const clean = (side: TextLine[]) =>
        side.filter((line) => !TXN_NOISE.test(line.text) || FACE_VALUE.test(line.text))
      const first = extractCard(clean(rows.top).map((line) => line.text).join('\n'), ocrConfidence)
      const second = extractCard(clean(rows.bottom).map((line) => line.text).join('\n'), ocrConfidence)
      if (first.code && second.code) return settle([first, second])
    }
  }

  const cut = columnCut(text)
  if (cut !== null) {
    const left: string[] = []
    const right: string[] = []
    for (const line of text.split('\n')) {
      left.push(line.slice(0, cut))
      right.push(line.slice(Math.min(cut, line.length)))
    }
    const first = extractCard(left.join('\n'), ocrConfidence)
    const second = extractCard(right.join('\n'), ocrConfidence)
    // Only a page with a real second card is split; anything else stays whole.
    if (first.code && second.code) return settle([first, second])
  }

  const segments = labelSegments(text)
  if (segments) {
    const found = segments
      .map((segment) => extractCard(segment, ocrConfidence))
      .filter((result) => Boolean(result.code))
    if (found.length >= 2) return settle(found, true)
  }

  return finish([extractCard(text, ocrConfidence)])
}
