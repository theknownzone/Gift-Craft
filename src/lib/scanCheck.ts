/**
 * What a scan row still needs before it can be trusted at a till. Every field
 * the app can read from a screenshot gets one of three answers: read cleanly,
 * read but worth a second look, or not there at all. Nothing here guesses a
 * value — it only says whether the value already on screen is believable, so a
 * missing amount or PIN stays missing instead of becoming a made-up number.
 */

export type FieldKey = 'brand' | 'code' | 'pin' | 'value' | 'expiry' | 'txn'

export type FieldState = 'ok' | 'check' | 'missing'

export type FieldCheck = {
  key: FieldKey
  label: string
  state: FieldState
  note: string
  value: string
}

export type ScanFields = {
  brand: string
  code: string
  pin: string
  value: string
  expiry: string
  txn?: string
  fieldConf?: Partial<Record<FieldKey, number>>
  /** The magnified re-reads of the date line did not agree with each other. */
  expiryDisagrees?: boolean
}

/** Below this the reader is guessing more than it is reading. */
export const LOOSE = 0.55

const LABELS: Record<FieldKey, string> = {
  brand: 'Company',
  code: 'Code',
  pin: 'PIN',
  value: 'Balance',
  expiry: 'Expiry',
  txn: 'Txn',
}

export function normalizeCode(code: string): string {
  return code.replace(/[^0-9a-z]/gi, '').toUpperCase()
}

function confidence(fields: ScanFields, key: FieldKey): number {
  const value = fields.fieldConf?.[key]
  if (typeof value !== 'number' || Number.isNaN(value)) return 0
  return Math.max(0, Math.min(1, value))
}

function dayStart(today: Date): number {
  return new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
}

function check(
  key: FieldKey,
  state: FieldState,
  note: string,
  value: string,
): FieldCheck {
  return { key, label: LABELS[key], state, note, value }
}

function checkBrand(fields: ScanFields): FieldCheck {
  const brand = fields.brand.trim()
  if (brand.length < 2) return check('brand', 'missing', 'Company was not read — type it', brand)
  if (confidence(fields, 'brand') > 0 && confidence(fields, 'brand') < LOOSE) {
    return check('brand', 'check', 'Company read loosely — compare with the screenshot', brand)
  }
  return check('brand', 'ok', `${brand} recognised`, brand)
}

function checkCode(fields: ScanFields): FieldCheck {
  const raw = fields.code.trim()
  const code = normalizeCode(raw)
  if (code.length === 0) return check('code', 'missing', 'No code read — copy it from the card', raw)
  if (code.length < 8) {
    return check('code', 'missing', `Only ${code.length} characters — a voucher code is longer`, raw)
  }
  if (confidence(fields, 'code') > 0 && confidence(fields, 'code') < LOOSE) {
    return check('code', 'check', 'Read loosely — check every digit against the screenshot', raw)
  }
  if (code.length > 24) return check('code', 'check', 'Unusually long — is the code only one part?', raw)
  return check('code', 'ok', `${code.length} characters`, raw)
}

function checkPin(fields: ScanFields): FieldCheck {
  const pin = fields.pin.trim()
  if (pin.length === 0) {
    return check('pin', 'missing', 'No PIN read — add it only if this voucher has one', '')
  }
  if (!/^[0-9]+$/.test(pin)) {
    return check('pin', 'check', 'Letters in the PIN — check it against the screenshot', pin)
  }
  const range = pinLength(fields.brand)
  if (pin.length < range.min || pin.length > range.max) {
    const usual = range.max === 6 ? 'PINs are usually 4 to 6' : `${fields.brand.trim()} PINs run ${range.min} to ${range.max}`
    return check('pin', 'check', `${pin.length} digits — ${usual}`, pin)
  }
  if (confidence(fields, 'pin') > 0 && confidence(fields, 'pin') < LOOSE) {
    return check('pin', 'check', 'Read loosely — check it digit by digit', pin)
  }
  return check('pin', 'ok', 'PIN read', pin)
}

/**
 * How long a PIN can honestly be. Amazon and BookMyShow print long numeric
 * PINs (14 to 16 digits), so a 15-digit number is normal there and only odd
 * elsewhere. Guessing a merchant from the PIN itself is not allowed.
 */
export function pinLength(brand: string): { min: number; max: number } {
  const name = brand.trim()
  if (/amazon/i.test(name)) return { min: 4, max: 15 }
  if (/book\s*my\s*show/i.test(name)) return { min: 4, max: 16 }
  if (/flipkart|myntra|croma|make\s*my\s*trip|nykaa|zomato|zepto/i.test(name)) return { min: 4, max: 12 }
  return { min: 4, max: 8 }
}

function checkValue(fields: ScanFields): FieldCheck {
  const raw = fields.value.trim()
  const value = Number(raw)
  if (!raw || !Number.isFinite(value) || value <= 0) {
    return check('value', 'missing', 'No balance read — add what is left on it', raw)
  }
  if (value > 100_000) return check('value', 'check', 'Big balance — is that the whole amount?', raw)
  if (confidence(fields, 'value') > 0 && confidence(fields, 'value') < LOOSE) {
    return check('value', 'check', 'Balance read loosely — compare it with the amount crop', raw)
  }
  return check('value', 'ok', `₹${Math.round(value)}`, raw)
}

function checkExpiry(fields: ScanFields, today: Date): FieldCheck {
  const raw = fields.expiry.trim()
  if (!raw) return check('expiry', 'missing', 'No expiry read — add the date if it has one', raw)
  const at = new Date(`${raw}T00:00:00`)
  if (Number.isNaN(at.getTime())) {
    return check('expiry', 'check', 'That date did not parse — pick it again', raw)
  }
  const days = Math.round((at.getTime() - dayStart(today)) / 86_400_000)
  if (days < 0) return check('expiry', 'check', 'This date has passed — check the year', raw)
  if (days > 3 * 365) return check('expiry', 'check', 'More than three years away — check the year', raw)
  if (fields.expiryDisagrees) {
    return check('expiry', 'check', 'The reads disagreed — compare the day with the crop', raw)
  }
  if (confidence(fields, 'expiry') > 0 && confidence(fields, 'expiry') < LOOSE) {
    return check('expiry', 'check', 'Read loosely — check the day and month', raw)
  }
  return check('expiry', 'ok', days === 0 ? 'Expires today' : `${days} days left`, raw)
}

function checkTxn(fields: ScanFields): FieldCheck | null {
  const txn = (fields.txn ?? '').trim()
  if (!txn) return null
  if (!/[0-9]/.test(txn)) return check('txn', 'check', 'No digits in the transaction line', txn)
  return check('txn', 'ok', 'Reference kept in the note', txn)
}

/** Every check for one row, in the order the fields appear in the form. */
export function checkScanFields(fields: ScanFields, today: Date = new Date()): FieldCheck[] {
  const checks = [
    checkBrand(fields),
    checkCode(fields),
    checkPin(fields),
    checkValue(fields),
    checkExpiry(fields, today),
  ]
  const txn = checkTxn(fields)
  if (txn) checks.push(txn)
  return checks
}

/**
 * A row is only "ready" when the three fields it cannot be saved without are
 * there. A blank balance is not a saveable voucher: it would claim ₹0, so it
 * goes back to the person instead of being written to the wallet.
 */
export function scanVerdict(checks: FieldCheck[]): FieldState {
  const required = checks.filter(
    (entry) => entry.key === 'brand' || entry.key === 'code' || entry.key === 'value',
  )
  if (required.some((entry) => entry.state === 'missing')) return 'missing'
  if (checks.some((entry) => entry.state === 'check')) return 'check'
  return 'ok'
}

/** The one line under a row: what a person should look at before saving. */
export function scanNote(checks: FieldCheck[]): string {
  const trouble = checks.filter((entry) => entry.state !== 'ok')
  if (trouble.length === 0) return 'Every field read cleanly'
  const first = trouble[0]
  if (trouble.length === 1) return `${first.label}: ${first.note}`
  return `${first.label}: ${first.note} · ${trouble.length - 1} more to check`
}

export type VerifyCounts = { clean: number; check: number; missing: number; total: number }

/** Counts for the summary line above the list. */
export function verifyCounts(rows: { checks: FieldCheck[] }[]): VerifyCounts {
  const counts: VerifyCounts = { clean: 0, check: 0, missing: 0, total: rows.length }
  for (const row of rows) {
    const verdict = scanVerdict(row.checks)
    if (verdict === 'ok') counts.clean += 1
    else if (verdict === 'missing') counts.missing += 1
    else counts.check += 1
  }
  return counts
}

/** Chips read left to right; this is the mark a chip shows. */
export function stateMark(state: FieldState): string {
  if (state === 'ok') return '✓'
  if (state === 'check') return '!'
  return '–'
}
