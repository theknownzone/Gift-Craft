import type { Category, GiftCard } from '../types.ts'
import type { BrandFolder } from './folders.ts'

/**
 * The corner-light colour a category wears, as a CSS slug. The palette itself
 * lives in `styles.css` (`--lit-*` in both the light and dark root), so the
 * same two colours light a folder, a voucher sheet and a chart.
 */
export const CATEGORY_LIT: Record<Category, string> = {
  Food: 'food',
  Fashion: 'shopping',
  Shopping: 'shopping',
  Groceries: 'groceries',
  Travel: 'travel',
  Beauty: 'beauty',
  Electronics: 'electronics',
  Entertainment: 'movies',
  Gaming: 'electronics',
  Apps: 'other',
  Other: 'other',
}

/**
 * A band is one row of the shelf: "Food & dining" holds every restaurant
 * folder, "Fashion & shopping" the clothes and marketplaces. A brand folder
 * belongs to exactly one band — the category most of its vouchers carry — so
 * the shelf never repeats a merchant and a cashier can jump straight to the
 * right shelf.
 */
export type BandIcon =
  | 'food'
  | 'fashion'
  | 'groceries'
  | 'shopping'
  | 'travel'
  | 'beauty'
  | 'electronics'
  | 'fun'
  | 'games'
  | 'apps'
  | 'other'

export type BandMeta = {
  key: Category
  icon: BandIcon
  labelKey: string
  blurbKey: string
  /** Tab and icon-tile colour; always a token, never a one-off hex. */
  accent: string
  /** Glyph colour that passes contrast on `accent`. */
  onAccent: string
}

/** Fixed narrative order, so a band never jumps around between reloads. */
export const BAND_META: BandMeta[] = [
  {
    key: 'Food',
    icon: 'food',
    labelKey: 'band.food',
    blurbKey: 'band.foodBlurb',
    accent: 'var(--tone-food)',
    onAccent: 'var(--on-tone)',
  },
  {
    key: 'Fashion',
    icon: 'fashion',
    labelKey: 'band.fashion',
    blurbKey: 'band.fashionBlurb',
    accent: 'var(--tone-fashion)',
    onAccent: 'var(--on-tone)',
  },
  {
    key: 'Groceries',
    icon: 'groceries',
    labelKey: 'band.groceries',
    blurbKey: 'band.groceriesBlurb',
    accent: 'var(--tone-groceries)',
    onAccent: 'var(--on-tone)',
  },
  {
    key: 'Shopping',
    icon: 'shopping',
    labelKey: 'band.shopping',
    blurbKey: 'band.shoppingBlurb',
    accent: 'var(--tone-shopping)',
    onAccent: 'var(--on-tone)',
  },
  {
    key: 'Travel',
    icon: 'travel',
    labelKey: 'band.travel',
    blurbKey: 'band.travelBlurb',
    accent: 'var(--tone-travel)',
    onAccent: 'var(--on-tone)',
  },
  {
    key: 'Beauty',
    icon: 'beauty',
    labelKey: 'band.beauty',
    blurbKey: 'band.beautyBlurb',
    accent: 'var(--tone-beauty)',
    onAccent: 'var(--on-tone)',
  },
  {
    key: 'Electronics',
    icon: 'electronics',
    labelKey: 'band.electronics',
    blurbKey: 'band.electronicsBlurb',
    accent: 'var(--tone-electronics)',
    onAccent: 'var(--on-tone)',
  },
  {
    key: 'Entertainment',
    icon: 'fun',
    labelKey: 'band.fun',
    blurbKey: 'band.funBlurb',
    accent: 'var(--tone-entertainment)',
    onAccent: 'var(--on-tone)',
  },
  {
    key: 'Gaming',
    icon: 'games',
    labelKey: 'band.games',
    blurbKey: 'band.gamesBlurb',
    accent: 'var(--tone-gaming)',
    onAccent: 'var(--on-tone)',
  },
  {
    key: 'Apps',
    icon: 'apps',
    labelKey: 'band.apps',
    blurbKey: 'band.appsBlurb',
    accent: 'var(--tone-apps)',
    onAccent: 'var(--on-tone)',
  },
  {
    key: 'Other',
    icon: 'other',
    labelKey: 'band.other',
    blurbKey: 'band.otherBlurb',
    accent: 'var(--tone-other)',
    onAccent: 'var(--on-tone)',
  },
]

/** Short chip labels: eight category names never fit two phone rows in full. */
export const BAND_SHORT_KEY: Record<string, string> = {
  Food: 'band.short.food',
  Fashion: 'band.short.fashion',
  Groceries: 'band.short.groceries',
  Shopping: 'band.short.shopping',
  Travel: 'band.short.travel',
  Beauty: 'band.short.beauty',
  Electronics: 'band.short.electronics',
  Entertainment: 'band.short.fun',
  Gaming: 'band.short.games',
  Apps: 'band.short.apps',
  Other: 'band.short.other',
}

export type Band = BandMeta & {
  folders: BrandFolder[]
  /** Every voucher in the band, used and lapsed included. */
  cardCount: number
  liveCards: number
  balance: number
  /** Days until the nearest usable voucher lapses; Infinity when none. */
  soonest: number
}

/** The category a folder files under: the one most of its vouchers carry. */
export function folderCategory(folder: BrandFolder): Category {
  const tally = new Map<Category, { cards: number; live: number }>()
  for (const card of folder.cards) {
    const entry = tally.get(card.category) ?? { cards: 0, live: 0 }
    entry.cards += 1
    if (card.status === 'active' && card.value > 0) entry.live += card.value
    tally.set(card.category, entry)
  }
  let best: Category = 'Other'
  let bestScore = { cards: -1, live: -1 }
  for (const [category, score] of tally) {
    if (
      score.cards > bestScore.cards ||
      (score.cards === bestScore.cards && score.live > bestScore.live) ||
      (score.cards === bestScore.cards &&
        score.live === bestScore.live &&
        category.localeCompare(best) < 0)
    ) {
      best = category
      bestScore = score
    }
  }
  return best
}

export function categoryBands(folders: BrandFolder[]): Band[] {
  const byCategory = new Map<Category, BrandFolder[]>()
  for (const folder of folders) {
    const category = folderCategory(folder)
    const list = byCategory.get(category)
    if (list) list.push(folder)
    else byCategory.set(category, [folder])
  }

  const bands: Band[] = []
  for (const meta of BAND_META) {
    const list = byCategory.get(meta.key)
    if (!list || list.length === 0) continue
    const cards = list.flatMap((folder) => folder.cards)
    bands.push({
      ...meta,
      folders: list,
      cardCount: cards.length,
      liveCards: list.reduce((total, folder) => total + folder.liveCards, 0),
      balance: list.reduce((total, folder) => total + folder.balance, 0),
      soonest: list.reduce((best, folder) => (folder.soonest < best ? folder.soonest : best), Infinity),
    })
    byCategory.delete(meta.key)
  }

  /* A category the app does not know yet still shows up, filed under Other
     rather than dropped. */
  const leftovers = [...byCategory.values()].flat()
  if (leftovers.length > 0) {
    const other = BAND_META[BAND_META.length - 1]
    const existing = bands.find((band) => band.key === 'Other')
    const list = existing ? [...existing.folders, ...leftovers] : leftovers
    const cards = list.flatMap((folder) => folder.cards)
    const merged: Band = {
      ...other,
      folders: list,
      cardCount: cards.length,
      liveCards: list.reduce((total, folder) => total + folder.liveCards, 0),
      balance: list.reduce((total, folder) => total + folder.balance, 0),
      soonest: list.reduce((best, folder) => (folder.soonest < best ? folder.soonest : best), Infinity),
    }
    if (existing) bands[bands.indexOf(existing)] = merged
    else bands.push(merged)
  }

  return bands
}

/** The one line under a band title: what it is worth and how many folders. */
export function bandLine(band: Band): string {
  const folders = band.folders.length === 1 ? '1 folder' : `${band.folders.length} folders`
  const vouchers = band.cardCount === 1 ? '1 voucher' : `${band.cardCount} vouchers`
  return `${folders} · ${vouchers}`
}

/** "₹1,200 usable" or "nothing usable right now". */
export function bandMoney(band: Band, format: (value: number) => string): string {
  if (band.liveCards === 0) return 'nothing usable'
  return `${format(band.balance)} usable`
}

/**
 * Voucher counts for the category menu. Every row counts its own band, so a row
 * never inherits the count of the band on screen: "Everything" is the whole
 * vault and Travel's number stays put while Shopping is open. `keep` carries
 * the active search and status filters, so each number says what the user would
 * actually get by picking that row.
 */
export function bandCardCounts(
  folders: BrandFolder[],
  keep: (card: GiftCard) => boolean,
): { all: number; byCategory: Map<Category, number> } {
  const known = new Set<Category>(BAND_META.map((meta) => meta.key))
  const byCategory = new Map<Category, number>()
  let all = 0
  for (const folder of folders) {
    const kept = folder.cards.filter(keep).length
    if (kept === 0) continue
    const own = folderCategory(folder)
    const key: Category = known.has(own) ? own : 'Other'
    byCategory.set(key, (byCategory.get(key) ?? 0) + kept)
    all += kept
  }
  return { all, byCategory }
}
