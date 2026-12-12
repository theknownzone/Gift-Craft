import type { GiftCard } from '../types'

export type Shot = { image: string; cards: GiftCard[] }

/**
 * One entry per original screenshot. A single picture can hold several
 * vouchers, so the cards that came from it share one entry instead of repeating
 * the same image once per card.
 */
export function shotsOf(cards: GiftCard[]): Shot[] {
  const order: string[] = []
  const buckets = new Map<string, GiftCard[]>()
  for (const card of cards) {
    if (!card.image) continue
    const key = card.image
    const list = buckets.get(key)
    if (list) list.push(card)
    else {
      buckets.set(key, [card])
      order.push(key)
    }
  }
  return order
    .map((key) => ({ image: key, cards: buckets.get(key) ?? [] }))
    .sort((a, b) => {
      const newest = (shot: Shot) =>
        shot.cards.reduce((best, card) => (card.addedAt > best ? card.addedAt : best), '')
      return newest(b).localeCompare(newest(a))
    })
}

export function shotCount(cards: GiftCard[]): number {
  return shotsOf(cards).length
}
