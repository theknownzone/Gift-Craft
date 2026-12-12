import type { GiftCard } from '../types'
import { normalizeCode } from './cards.ts'

/**
 * In-memory inverted index over the shelf. Rebuilt or updated per card, never
 * persisted, so it can never drift from the cards on disk: `upsert` replaces a
 * card's postings in place, which makes re-indexing the same card idempotent.
 */
export type SearchIndex = {
  postings: Map<string, Set<string>>
  cards: Map<string, GiftCard>
}

export type Hit = { id: string; score: number }

const FIELD_WEIGHT = { brand: 6, code: 5, pin: 4, category: 2, note: 1 } as const

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? []
}

function codeParts(code: string): string[] {
  const flat = normalizeCode(code).toLowerCase()
  if (!flat) return []
  const parts = [flat]
  for (let i = 0; i + 4 <= flat.length; i += 4) parts.push(flat.slice(i, i + 4))
  return parts
}

function tokensOf(card: GiftCard): string[] {
  return [
    ...words(card.brand),
    ...codeParts(card.code),
    ...words(card.pin ?? ''),
    ...words(card.category),
    ...words(card.note),
  ]
}

function weightOf(token: string, card: GiftCard): number {
  if (words(card.brand).includes(token)) return FIELD_WEIGHT.brand
  if (codeParts(card.code).includes(token)) return FIELD_WEIGHT.code
  if (words(card.pin ?? '').includes(token)) return FIELD_WEIGHT.pin
  if (words(card.category).includes(token)) return FIELD_WEIGHT.category
  if (words(card.note).includes(token)) return FIELD_WEIGHT.note
  return 1
}

export function buildIndex(cards: GiftCard[]): SearchIndex {
  const index: SearchIndex = { postings: new Map(), cards: new Map() }
  for (const card of cards) upsert(index, card)
  return index
}

export function upsert(index: SearchIndex, card: GiftCard): void {
  const previous = index.cards.get(card.id)
  if (previous) remove(index, card.id)
  index.cards.set(card.id, card)
  for (const token of tokensOf(card)) {
    const ids = index.postings.get(token) ?? new Set<string>()
    ids.add(card.id)
    index.postings.set(token, ids)
  }
}

export function remove(index: SearchIndex, id: string): void {
  const card = index.cards.get(id)
  if (!card) return
  for (const token of tokensOf(card)) {
    const ids = index.postings.get(token)
    if (!ids) continue
    ids.delete(id)
    if (ids.size === 0) index.postings.delete(token)
  }
  index.cards.delete(id)
}

/** One edit apart: a missing, extra, wrong or swapped letter. */
function near(a: string, b: string): boolean {
  if (a === b) return true
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  let j = 0
  let slack = 1
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1
      j += 1
      continue
    }
    if (slack === 0) return false
    slack -= 1
    if (a.length > b.length) i += 1
    else if (a.length < b.length) j += 1
    else {
      i += 1
      j += 1
    }
  }
  return true
}

function tokenIds(index: SearchIndex, token: string): { ids: Set<string>; exact: boolean } {
  const direct = index.postings.get(token)
  if (direct) return { ids: direct, exact: true }
  if (token.length < 4) return { ids: new Set(), exact: false }
  const loose = new Set<string>()
  for (const [known, ids] of index.postings) {
    if (near(token, known)) for (const id of ids) loose.add(id)
  }
  return { ids: loose, exact: false }
}

/**
 * Ranked hits: every word of the query must land on a card (typo-tolerant on
 * brands), score sums field weights, then a fallback pass finds codes pasted
 * from the middle of a voucher. Empty query returns nothing to rank.
 */
export function searchCards(index: SearchIndex, query: string, limit = 100): Hit[] {
  const terms = words(query)
  if (terms.length === 0) return []

  const perTerm: Set<string>[] = []
  for (const term of terms) {
    const { ids } = tokenIds(index, term)
    const matched = new Set(ids)
    for (const [token, posting] of index.postings) {
      if (token.startsWith(term) && token !== term) for (const id of posting) matched.add(id)
    }
    perTerm.push(matched)
  }

  const candidates = new Set(perTerm[0] ?? [])
  for (const set of perTerm.slice(1)) {
    for (const id of [...candidates]) if (!set.has(id)) candidates.delete(id)
  }

  const pasted = normalizeCode(query).toLowerCase()
  if (pasted.length >= 3) {
    for (const [id, card] of index.cards) {
      if (normalizeCode(card.code).toLowerCase().includes(pasted)) candidates.add(id)
    }
  }

  const hits: Hit[] = []
  for (const id of candidates) {
    const card = index.cards.get(id)
    if (!card) continue
    let score = 0
    for (const term of terms) {
      const best = Math.max(
        ...tokensOf(card).map((token) => {
          const base = weightOf(token, card)
          if (token === term) return base
          if (token.startsWith(term)) return base * 0.6
          if (near(term, token)) return base * 0.4
          return 0
        }),
        0,
      )
      score += best
    }
    if (normalizeCode(card.code).toLowerCase().includes(pasted) && pasted.length >= 3) score += 2
    if (score > 0) hits.push({ id, score })
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, limit)
}
