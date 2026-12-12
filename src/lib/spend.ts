import type { GiftCard, Spend } from '../types.ts'
import { isoToday } from './cards.ts'

export function spendsOf(card: GiftCard): Spend[] {
  return card.spends ?? []
}

/** Everything logged against one card, in paise-free whole rupees. */
export function spentOn(card: GiftCard): number {
  return spendsOf(card).reduce((sum, spend) => sum + spend.amount, 0)
}

export function spentTotal(cards: GiftCard[]): number {
  return cards.reduce((sum, card) => sum + spentOn(card), 0)
}

/**
 * Records money taken off a card. The amount is clamped to the balance, and a
 * card that reaches zero closes itself, so the shelf never shows money that is
 * already gone.
 */
export function logSpend(
  card: GiftCard,
  amount: number,
  now: Date = new Date(),
  note = '',
): GiftCard {
  const rounded = Math.round(Number(amount))
  if (!Number.isFinite(rounded) || rounded <= 0 || card.value <= 0) return card
  const spent = Math.min(rounded, card.value)
  const left = card.value - spent
  const entry: Spend = {
    id: `spend-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    amount: spent,
    at: now.toISOString(),
    note: note.trim().slice(0, 80),
  }
  return {
    ...card,
    value: left,
    status: left === 0 ? 'used' : card.status,
    spends: [entry, ...spendsOf(card)],
  }
}

/**
 * The card worth spending first: the soonest expiry among live cards that still
 * hold money. A tie goes to the bigger balance, because that is the one you
 * would lose most by forgetting.
 */
export function nextToUse(cards: GiftCard[], now: Date = new Date()): GiftCard | null {
  const today = isoToday(now)
  const live = cards.filter(
    (card) => card.status === 'active' && card.value > 0 && card.expiry >= today,
  )
  live.sort((a, b) => a.expiry.localeCompare(b.expiry) || b.value - a.value)
  return live[0] ?? null
}

/**
 * A full claim: the remaining balance becomes one spend entry, exactly once,
 * and the card closes. Nothing is left over to drift between the totals.
 */
export function claimFull(card: GiftCard, now: Date = new Date(), note = ''): GiftCard {
  const claimed =
    card.value > 0 ? logSpend(card, card.value, now, note || 'Claimed in full') : card
  return { ...claimed, status: 'used', closeKind: 'claim' }
}

/**
 * Closes a card whose redeemed amount nobody knows. No spend is invented: the
 * balance is closed off, and `closeKind` keeps it out of confirmed spending.
 */
export function closeUnknown(card: GiftCard): GiftCard {
  return { ...card, status: 'used', closeKind: 'unknown' }
}

/**
 * Takes a spend back off a card — the entry that was typed one digit wrong.
 * The money returns, a card that closed itself at zero reopens, and nothing
 * else in the history moves. An unknown id changes nothing.
 */
export function undoSpend(card: GiftCard, spendId: string): GiftCard {
  const entry = spendsOf(card).find((spend) => spend.id === spendId)
  if (!entry) return card
  const value = card.value + entry.amount
  const reopened = card.status === 'used' && value > 0
  return {
    ...card,
    value,
    status: reopened ? 'active' : card.status,
    closeKind: reopened ? undefined : card.closeKind,
    spends: spendsOf(card).filter((spend) => spend.id !== spendId),
  }
}
