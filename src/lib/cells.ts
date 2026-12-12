import type { Category, GiftCard } from '../types.ts'
import { CATEGORIES } from '../types.ts'
import { daysUntil } from './cards.ts'

export type Cell = {
  category: Category
  cards: GiftCard[]
  /** Balance still sitting in this cell. */
  total: number
  /** Cards that can still be spent. */
  live: number
  /** Days until the soonest live card dies; Infinity when none can be spent. */
  soonest: number
}

function soonestOf(cards: GiftCard[]): number {
  let best = Number.POSITIVE_INFINITY
  for (const card of cards) {
    if (card.status !== 'active') continue
    const days = daysUntil(card.expiry)
    if (days < 0) continue
    if (days < best) best = days
  }
  return best
}

/**
 * One cell per category, so Food, Entertainment and Beauty never share a shelf.
 * Cells are ordered by how soon something inside them dies — the cell holding
 * today's voucher sits above the cell holding next year's — with the fixed
 * category order as the tie-break and the bigger balance breaking a tie after
 * that. Cards inside a cell keep the order they were handed in.
 */
export function groupByCell(cards: GiftCard[]): Cell[] {
  const groups = new Map<Category, GiftCard[]>()
  for (const card of cards) {
    const list = groups.get(card.category)
    if (list) list.push(card)
    else groups.set(card.category, [card])
  }

  return [...groups.entries()]
    .map(([category, list]) => ({
      category,
      cards: list,
      total: list.reduce(
        (sum, card) =>
          sum + (card.status === 'active' && daysUntil(card.expiry) >= 0 ? card.value : 0),
        0,
      ),
      live: list.filter((card) => card.status === 'active' && daysUntil(card.expiry) >= 0).length,
      soonest: soonestOf(list),
    }))
    .sort(
      (a, b) =>
        a.soonest - b.soonest ||
        b.total - a.total ||
        CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category),
    )
}
