import type { GiftCard } from '../types.ts'
import { daysUntil } from './cards.ts'

/**
 * One folder per brand. A folder knows what its own shelf is worth so the grid
 * can be read without opening any of them.
 */
export type BrandFolder = {
  /** Lower-cased brand, so "Swiggy" and "swiggy" land in one folder. */
  key: string
  brand: string
  cards: GiftCard[]
  count: number
  /** Cards you can still spend: active and not lapsed. */
  liveCards: number
  /** Balance on usable cards only; lapsed and used keep their history, not their money. */
  balance: number
  /** Days until the next live card in this folder expires; Infinity when none. */
  soonest: number
  /** Live cards whose date has already passed. */
  expired: number
}

export function brandFolders(cards: GiftCard[]): BrandFolder[] {
  const groups = new Map<string, GiftCard[]>()
  for (const card of cards) {
    const name = card.brand.trim() || 'Unknown brand'
    const key = name.toLowerCase()
    const list = groups.get(key)
    if (list) list.push(card)
    else groups.set(key, [card])
  }

  return [...groups.entries()]
    .map(([key, list]) => {
      const usable = list.filter(
        (card) => card.status === 'active' && daysUntil(card.expiry) >= 0,
      )
      return {
        key,
        brand: list[0].brand.trim() || 'Unknown brand',
        cards: list,
        count: list.length,
        liveCards: usable.length,
        balance: usable.reduce((total, card) => total + card.value, 0),
        soonest: usable.reduce((best, card) => {
          const days = daysUntil(card.expiry)
          return days < best ? days : best
        }, Number.POSITIVE_INFINITY),
        expired: list.filter(
          (card) => card.status === 'active' && daysUntil(card.expiry) < 0,
        ).length,
      }
    })
    .sort(
      (a, b) =>
        // Usable folders first, then by nearest expiry — what a cashier needs.
        (b.liveCards > 0 ? 1 : 0) -
          (a.liveCards > 0 ? 1 : 0) ||
        a.soonest - b.soonest ||
        b.balance - a.balance ||
        b.count - a.count ||
        a.brand.localeCompare(b.brand),
    )
}

/** Shelf sort the person picked: 'expiry' is the default, 'balance' the choice. */
export type FolderSort = 'expiry' | 'balance'

export function sortFolders(folders: BrandFolder[], sort: FolderSort): BrandFolder[] {
  if (sort === 'balance') {
    return [...folders].sort(
      (a, b) =>
        (b.liveCards > 0 ? 1 : 0) -
          (a.liveCards > 0 ? 1 : 0) ||
        b.balance - a.balance ||
        b.count - a.count ||
        a.brand.localeCompare(b.brand),
    )
  }
  return folders
}

/** The gold row and the two beside it: brands worth the most right now. */
export function topBrands(folders: BrandFolder[], limit: number = 3): BrandFolder[] {
  const size = Math.max(1, Math.floor(limit))
  return folders.filter((folder) => folder.balance > 0).slice(0, size)
}

/** "3 vouchers · 2 usable" — the line under the brand name. */
export function folderLine(folder: BrandFolder): string {
  const vouchers = folder.count === 1 ? '1 voucher' : `${folder.count} vouchers`
  if (folder.liveCards === 0) return `${vouchers} · all used or lapsed`
  if (folder.liveCards === folder.count) return vouchers
  return `${vouchers} · ${folder.liveCards} usable`
}

/** "12 days left", "today is the last day", "2 cards have lapsed". */
export function folderClock(folder: BrandFolder): string {
  const lapsed = folder.cards.filter(
    (card) => card.status === 'active' && daysUntil(card.expiry) < 0,
  ).length
  if (folder.liveCards === 0) {
    if (lapsed === 0) return 'Nothing to spend'
    return lapsed === 1 ? '1 voucher has lapsed' : `${lapsed} vouchers have lapsed`
  }
  if (folder.soonest === Number.POSITIVE_INFINITY) return 'No expiry saved'
  if (folder.soonest === 0) return 'Last day today'
  if (folder.soonest === 1) return '1 day left'
  return `${folder.soonest} days left`
}
