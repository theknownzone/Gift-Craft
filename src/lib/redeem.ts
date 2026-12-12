import type { GiftCard } from '../types.ts'
import { templateFor } from './brandTemplates.ts'

export type RedemptionLink = { url: string; host: string; source: 'user' | 'merchant' }

function asWebUrl(raw: string | undefined): URL | null {
  if (!raw) return null
  try {
    const url = new URL(raw.trim())
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url
  } catch {
    return null
  }
}

/**
 * The only place a claim can open a browser tab. The link comes from a URL the
 * user saved on the voucher or from the curated merchant list — never built out
 * of a voucher code, and never carrying a code or PIN in the query string.
 */
export function redemptionLink(card: GiftCard): RedemptionLink | null {
  const saved = asWebUrl(card.redemptionUrl)
  if (saved) {
    return { url: saved.toString(), host: saved.host.replace(/^www\./, ''), source: 'user' }
  }
  const merchant = asWebUrl(templateFor(card.brand)?.site)
  if (merchant) {
    return { url: merchant.toString(), host: merchant.host.replace(/^www\./, ''), source: 'merchant' }
  }
  return null
}

/** The code with only its last four characters showing, for a closed voucher. */
export function maskedCode(code: string): string {
  const clean = String(code ?? '').replace(/\s+/g, '')
  if (clean.length <= 4) return clean
  const tail = clean.slice(-4)
  return `•••• ${tail}`
}

/**
 * A PIN with every digit but the last two hidden. Leading zeroes survive in the
 * clipboard copy; this is only the on-screen masking.
 */
export function maskedPin(pin: string | undefined): string {
  const clean = String(pin ?? '').trim()
  if (!clean) return ''
  if (clean.length <= 2) return '••'
  return `${'•'.repeat(clean.length - 2)}${clean.slice(-2)}`
}
