/**
 * Money is stored, summed and subtracted in integer paise. Nothing in the app
 * keeps rupees as a float: 25.50 typed into the spend field became 2550 when the
 * field stripped the dot, and a float balance cannot be reconciled to the paisa.
 */
export const PAISE = 100

/** Rupees (typed, parsed or seeded) to integer paise. */
export function toPaise(rupees: number): number {
  return Number.isFinite(rupees) ? Math.round(rupees * PAISE) : 0
}

/** Integer paise back to rupees, for display-only formatting. */
export function fromPaise(paise: number): number {
  return Number.isFinite(paise) ? paise / PAISE : 0
}

/**
 * Reads an amount a person typed or pasted — "₹1,250.50", "25.5", "125" — and
 * returns integer paise. Returns null for anything that is not a plain,
 * non-negative amount of at most two decimals, so the caller can say what is
 * wrong instead of quietly turning "25.50" into 2550.
 */
export function parseAmount(text: string): number | null {
  const cleaned = String(text ?? '')
    .replace(/[₹$€£,\s]/g, '')
    .replace(/^\+/, '')
  if (!cleaned) return null
  if (!/^\d*(\.\d{0,2})?$/.test(cleaned)) return null
  if (cleaned === '.' || cleaned === '') return null
  const [whole, fraction = ''] = cleaned.split('.')
  const rupees = Number(whole || '0')
  if (!Number.isFinite(rupees)) return null
  const paise = Number((fraction + '00').slice(0, 2))
  return Math.round(rupees) * PAISE + paise
}

/** True when the text is a usable amount: present, numeric and above zero. */
export function isPositiveAmount(text: string): boolean {
  const paise = parseAmount(text)
  return paise !== null && paise > 0
}

/** "20.4%" — one decimal only when the share is not a whole number. */
export function shareText(part: number, whole: number): string {
  if (!whole) return '0%'
  const percent = Math.round((part / whole) * 1000) / 10
  return `${Number.isInteger(percent) ? percent.toFixed(0) : percent.toFixed(1)}%`
}

/** Keeps a typed amount from carrying more than two decimals while editing. */
export function limitDecimals(text: string): string {
  const cleaned = text.replace(/[^\d.]/g, '')
  const firstDot = cleaned.indexOf('.')
  if (firstDot === -1) return cleaned
  const whole = cleaned.slice(0, firstDot)
  const fraction = cleaned.slice(firstDot + 1).replace(/\./g, '').slice(0, 2)
  return `${whole}.${fraction}`
}
