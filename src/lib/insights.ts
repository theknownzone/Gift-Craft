import type { Category, GiftCard } from '../types.ts'
import { CATEGORIES } from '../types.ts'
import { daysUntil, startOfToday } from './cards.ts'

export type Totals = {
  received: number
  outstanding: number
  used: number
  wasted: number
  saved: number
  rescued: number
  rescuedCount: number
  liveCards: number
  lapsedCards: number
  /** Filed away: still owned, but not in the till-usable balance. */
  archived: number
  /** Value that left a card with no spend record — a hand-edited balance, or a
   *  card closed before this version wrote a spend. Labelled, never unexplained. */
  adjusted: number
  /** Closed without knowing what the merchant took. Not confirmed spending. */
  unknownClosed: number
}

export type MonthPoint = { key: string; label: string; received: number; used: number }

export type CategorySlice = { category: Category; value: number; share: number }

function atDay(iso: string): number {
  const date = new Date(`${iso.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime()) ? Number.NaN : date.getTime()
}

/** Value still spendable at a till: not spent or closed, not lapsed, not archived. */
function liveValue(card: GiftCard): number {
  if (card.status !== 'active') return 0
  if (isLapsed(card)) return 0
  return Math.max(0, card.value)
}

function isLapsed(card: GiftCard): boolean {
  return card.status === 'active' && daysUntil(card.expiry) < 0
}

/**
 * The four numbers the insights page is built on:
 * received (everything that arrived), used (spent or closed), wasted (lapsed
 * unused) and saved (spent before the deadline). Rescued is the subset of
 * saved money that was spent in a card's final week — the near misses.
 *
 * Every paisa that arrived lands in exactly one bucket: spent, closed, lapsed,
 * still usable, or `adjusted`. Without that last bucket ₹1,000 of a ₹35,725
 * wallet went missing between the four headline numbers.
 */
export function totals(cards: GiftCard[]): Totals {
  let received = 0
  let outstanding = 0
  let wasted = 0
  let spent = 0
  let closed = 0
  let adjusted = 0
  let unknownClosed = 0
  let saved = 0
  let rescued = 0
  let rescuedCount = 0
  let liveCards = 0
  let lapsedCards = 0
  let archived = 0

  for (const card of cards) {
    const spentHere = (card.spends ?? []).reduce((sum, spend) => sum + spend.amount, 0)
    const original = Math.max(card.originalValue || 0, card.value + spentHere)
    received += original

    if (card.status === 'used') {
      closed += Math.max(0, card.value)
      if (card.closeKind === 'unknown') unknownClosed += Math.max(0, card.value)
    } else if (card.status === 'archived') {
      // Filed away: not spendable from the shelf, so never part of the usable
      // figure the shelf, Home and the week ahead all quote.
      archived += Math.max(0, card.value)
    } else if (isLapsed(card)) {
      wasted += Math.max(0, card.value)
      lapsedCards += 1
    } else {
      outstanding += Math.max(0, card.value)
      liveCards += 1
    }

    // The part of a card's face value that is neither spent, closed, lapsed nor
    // still usable. Named, so the wallet adds up.
    adjusted += Math.max(0, original - Math.max(0, card.value) - spentHere)

    for (const spend of card.spends ?? []) {
      spent += spend.amount
      const spentAt = atDay(spend.at)
      const expiry = atDay(card.expiry)
      if (Number.isFinite(expiry) && Number.isFinite(spentAt)) {
        if (spentAt <= expiry) {
          saved += spend.amount
          const daysBefore = Math.round((expiry - spentAt) / 86_400_000)
          if (daysBefore <= 7) {
            rescued += spend.amount
            rescuedCount += 1
          }
        }
      } else {
        saved += spend.amount
      }
    }
  }

  return {
    received,
    outstanding,
    used: spent + closed,
    wasted,
    saved,
    rescued,
    rescuedCount,
    liveCards,
    lapsedCards,
    archived,
    adjusted,
    unknownClosed,
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Six months of arrivals and spend, oldest first, ready for the bar chart. */
export function monthlySeries(cards: GiftCard[], months = 6, now = new Date()): MonthPoint[] {
  const points: MonthPoint[] = []
  const index = new Map<string, MonthPoint>()
  for (let offset = months - 1; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const key = `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}`
    const point: MonthPoint = { key, label: MONTHS[date.getMonth()], received: 0, used: 0 }
    points.push(point)
    index.set(key, point)
  }
  for (const card of cards) {
    const addedKey = (card.addedAt || '').slice(0, 7)
    const added = index.get(addedKey)
    if (added) added.received += card.originalValue || card.value
    for (const spend of card.spends ?? []) {
      const spendKey = (spend.at || '').slice(0, 7)
      const point = index.get(spendKey)
      if (point) point.used += spend.amount
    }
  }
  return points
}

/** Live balance by category, largest first, with each slice's share. */
export function categoryBreakdown(cards: GiftCard[]): CategorySlice[] {
  const sums = new Map<Category, number>()
  for (const card of cards) {
    if (card.status !== 'active' || isLapsed(card)) continue
    sums.set(card.category, (sums.get(card.category) ?? 0) + liveValue(card))
  }
  const total = [...sums.values()].reduce((sum, value) => sum + value, 0)
  return CATEGORIES.map((category) => ({
    category,
    value: sums.get(category) ?? 0,
    share: total > 0 ? (sums.get(category) ?? 0) / total : 0,
  }))
    .filter((slice) => slice.value > 0)
    .sort((a, b) => b.value - a.value)
}

export type BrandTotal = { brand: string; value: number; cards: number }

export function topBrands(cards: GiftCard[], limit = 5): BrandTotal[] {
  const map = new Map<string, BrandTotal>()
  for (const card of cards) {
    if (card.status !== 'active' || isLapsed(card)) continue
    const key = card.brand.trim()
    const entry = map.get(key) ?? { brand: key, value: 0, cards: 0 }
    entry.value += liveValue(card)
    entry.cards += 1
    map.set(key, entry)
  }
  return [...map.values()].sort((a, b) => b.value - a.value).slice(0, limit)
}

/** Card that should be spent first: soonest live balance. */
export function nextToSpend(cards: GiftCard[]): GiftCard | null {
  const live = cards.filter((card) => card.status === 'active' && card.value > 0 && daysUntil(card.expiry) >= 0)
  if (live.length === 0) return null
  return live.sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry) || b.value - a.value)[0]
}

export function atRisk(cards: GiftCard[], withinDays = 7): GiftCard[] {
  return cards
    .filter((card) => card.status === 'active' && card.value > 0)
    .filter((card) => {
      const days = daysUntil(card.expiry)
      return days >= 0 && days <= withinDays
    })
    .sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry))
}

/** ISO days (0..6) from today, used to bucket the week strip and the plan. */
export function isoDayOffset(offset: number): string {
  const date = startOfToday()
  date.setDate(date.getDate() + offset)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}
