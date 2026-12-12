import type { GiftCard } from '../types'
import { CATEGORIES } from '../types.ts'
import { formatDate, isoToday, money, normalizeCode } from './cards.ts'

export type Backup = {
  app: 'card-crate'
  version: 1
  exportedAt: string
  cards: GiftCard[]
}

export function makeBackup(cards: GiftCard[]): string {
  const payload: Backup = {
    app: 'card-crate',
    version: 1,
    exportedAt: new Date().toISOString(),
    cards,
  }
  return JSON.stringify(payload, null, 2)
}

function cleanCard(raw: unknown): GiftCard {
  const card = raw as Partial<GiftCard>
  if (!card || typeof card.brand !== 'string' || typeof card.code !== 'string') {
    throw new Error('A card in this file is missing its company or code')
  }
  const value = Number(card.value)
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`"${card.brand}" has no readable balance`)
  }
  const expiry = typeof card.expiry === 'string' ? card.expiry : ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
    throw new Error(`"${card.brand}" has no readable expiry date`)
  }
  const category = CATEGORIES.includes(card.category as GiftCard['category'])
    ? (card.category as GiftCard['category'])
    : 'Other'
  return {
    id: typeof card.id === 'string' && card.id ? card.id : `card-${Math.random().toString(36).slice(2, 10)}`,
    brand: card.brand.trim().slice(0, 60),
    code: normalizeCode(card.code),
    pin: typeof card.pin === 'string' ? card.pin.replace(/\D/g, '').slice(0, 8) : '',
    value: Math.round(value),
    originalValue: Math.round(Number(card.originalValue) || value),
    expiry,
    category,
    note: typeof card.note === 'string' ? card.note.slice(0, 140) : '',
    image: typeof card.image === 'string' ? card.image : null,
    status: card.status === 'used' ? 'used' : 'active',
    addedAt: /^\d{4}-\d{2}-\d{2}$/.test(card.addedAt ?? '')
      ? (card.addedAt as string)
      : new Date().toISOString().slice(0, 10),
    spends: Array.isArray(card.spends)
      ? card.spends
          .filter((spend) => spend && Number(spend.amount) > 0)
          .map((spend) => ({
            id:
              typeof spend.id === 'string' && spend.id
                ? spend.id
                : `spend-${Math.random().toString(36).slice(2, 10)}`,
            amount: Math.round(Number(spend.amount)),
            at: typeof spend.at === 'string' ? spend.at : new Date().toISOString(),
            note: typeof spend.note === 'string' ? spend.note.slice(0, 80) : '',
          }))
      : [],
  }
}

/** Reads our own export (or a bare array of cards) and validates every row. */
export function parseBackup(text: string): GiftCard[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('That file is not a Card Crate backup')
  }
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray((parsed as Backup)?.cards)
      ? (parsed as Backup).cards
      : null
  if (!list) throw new Error('That file has no cards in it')
  if (list.length > 2000) throw new Error('That backup has too many cards')
  return list.map(cleanCard)
}

function cell(value: string | number): string {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function cardsToCsv(cards: GiftCard[]): string {
  const head = ['Company', 'Code', 'PIN', 'Balance', 'Original', 'Spent', 'Expires', 'Shelf', 'Status', 'Note', 'Added']
  const rows = cards.map((card) => [
    card.brand,
    card.code,
    card.pin ?? '',
    card.value,
    card.originalValue,
    card.originalValue - card.value,
    card.expiry,
    card.category,
    card.status,
    card.note,
    card.addedAt,
  ])
  return [head, ...rows].map((row) => row.map(cell).join(',')).join('\n')
}

/**
 * Plain-text sheet grouped by store, with every code exactly as stored so it can
 * be pasted straight into a checkout box or read out to someone on the phone.
 */
export function cardsToText(cards: GiftCard[], now = new Date()): string {
  const date = isoToday(now)
  const lines = [
    'Card Crate — every code',
    `Saved ${date} · ${cards.length} ${cards.length === 1 ? 'card' : 'cards'}`,
  ]
  if (cards.length === 0) {
    lines.push('', 'No cards on the shelf yet.')
    return `${lines.join('\n')}\n`
  }

  const byStore = new Map<string, GiftCard[]>()
  for (const card of cards) {
    const key = card.brand.trim() || 'Unknown store'
    const list = byStore.get(key) ?? []
    list.push(card)
    byStore.set(key, list)
  }
  const stores = [...byStore.entries()].sort((a, b) => a[0].localeCompare(b[0]))

  for (const [store, list] of stores) {
    lines.push('', `${store} — ${list.length} ${list.length === 1 ? 'card' : 'cards'}`)
    for (const card of list) {
      lines.push(`  ${card.code}${card.pin ? `   PIN ${card.pin}` : ''}`)
      const balance = `${money(card.value)}${
        card.originalValue > card.value ? ` of ${money(card.originalValue)}` : ''
      }`
      lines.push(
        `    ${balance} · expires ${formatDate(card.expiry)}${card.status === 'used' ? ' · used' : ''} · ${card.category}`,
      )
      if (card.note.trim()) lines.push(`    Note: ${card.note.trim()}`)
    }
  }
  return `${lines.join('\n')}\n`
}

export function downloadFile(name: string, body: string, type: string): void {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
