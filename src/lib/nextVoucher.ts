import type { GiftCard } from '../types.ts'
import { daysUntil } from './cards.ts'

/**
 * "Agla voucher": after one voucher is marked used, what is the next one from
 * the same merchant that can still be spent? Nearest expiry first, and only
 * vouchers that would actually work at the till: not expired, not archived,
 * not already used, and not zero balance.
 */
export type NextVoucher = {
  next: GiftCard | null
  /** True only when every voucher from this merchant is marked used. */
  allUsed: boolean
}

const sameBrand = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export function usableNow(card: GiftCard): boolean {
  if (card.status !== 'active') return false
  if (card.value <= 0) return false
  if (card.expiry && daysUntil(card.expiry) < 0) return false
  return true
}

const expiryRank = (card: GiftCard) => (card.expiry ? daysUntil(card.expiry) : Number.MAX_SAFE_INTEGER)

export function nextVoucher(cards: GiftCard[], card: GiftCard): NextVoucher {
  const siblings = cards.filter((entry) => entry.id !== card.id && sameBrand(entry.brand, card.brand))
  const usable = siblings
    .filter((entry) => usableNow(entry))
    .sort((a, b) => expiryRank(a) - expiryRank(b) || a.value - b.value)

  /* The card being marked is already spent by the time this is read, so only
     the others are checked: no siblings left means every voucher is used. */
  const allUsed = siblings.every((entry) => entry.status === 'used')
  return { next: usable[0] ?? null, allUsed }
}
