import type { BarcodeFormat, Category, Currency, GiftCard, ItemType } from '../types.ts'
import { CATEGORIES, ITEM_TYPE_KEYS } from '../types.ts'
import { brandColor as brandColorFromCatalog } from './brands.ts'
import { PAISE, fromPaise } from './money.ts'

export const STORAGE_KEY = 'card-crate.cards.v1'

const FALLBACK_COLORS = ['#4C6EF5', '#7048E8', '#C2255C', '#0B7285', '#E8590C', '#5C940D']

const CATEGORY_COLORS: Record<Category, string> = {
  Food: '#FFD426',
  Fashion: '#FFAF7A',
  Groceries: '#A8E6A0',
  Shopping: '#FF9CC4',
  Travel: '#4FE3FF',
  Beauty: '#FFB6E1',
  Electronics: '#B6C8FF',
  Entertainment: '#FF8A5C',
  Gaming: '#C8B6FF',
  Apps: '#9CD8F5',
  Other: '#D9F2E4',
}

export function categoryColor(category: Category): string {
  return CATEGORY_COLORS[category] ?? '#CDE3C8'
}

export function brandColor(brand: string): string {
  const key = brand.trim().toLowerCase()
  const known = brandColorFromCatalog(brand)
  if (known !== '#6b6156') return known
  let hash = 0
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) % 9973
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length]
}

export function monogram(brand: string): string {
  const words = brand.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '·'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

export function rgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  const num = Number.parseInt(full, 16)
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function normalizeCode(code: string): string {
  return code.replace(/[^a-z0-9]/gi, '').toUpperCase()
}

export function groupCode(code: string): string {
  const clean = normalizeCode(code)
  if (!clean) return ''
  return clean.replace(/(.{4})/g, '$1 ').trim()
}

const CURRENCY_LOCALE: Record<Currency, string> = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
  AED: 'en-AE',
}

let activeCurrency: Currency = 'INR'

/** Every amount in the app is formatted with the user's chosen currency. */
export function setCurrency(next: Currency): void {
  activeCurrency = next
}

export function activeCurrencyCode(): Currency {
  return activeCurrency
}

/**
 * Formats integer paise for display. A whole amount stays whole (₹125), an
 * amount with paise keeps both digits (₹99.50) so a partial redemption is never
 * rounded into a different number.
 */
const formats=new Map<string,Intl.NumberFormat>()
function cachedFormat(key:string, options:Intl.NumberFormatOptions){
  const id=activeCurrency+key
  const cached=formats.get(id)
  if(cached)return cached
  const fmt=new Intl.NumberFormat(CURRENCY_LOCALE[activeCurrency],options)
  formats.set(id,fmt)
  return fmt
}
export function money(paise: number): string {
  const safe = Number.isFinite(paise) ? Math.round(paise) : 0
  const digits = activeCurrency === 'INR' ? (Math.abs(safe) % PAISE === 0 ? 0 : 2) : 2
  return cachedFormat('money'+digits, {
    style: 'currency',
    currency: activeCurrency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(fromPaise(safe))
}

/** Just the number, for big display figures that carry their own currency mark. */
export function numberText(paise: number): string {
  const safe = Number.isFinite(paise) ? Math.round(paise) : 0
  return cachedFormat('num'+(safe%PAISE===0), {
    maximumFractionDigits: Math.abs(safe) % PAISE === 0 ? 0 : 2,
  }).format(fromPaise(safe))
}

export function currencySymbol(): string {
  const parts = new Intl.NumberFormat(CURRENCY_LOCALE[activeCurrency], {
    style: 'currency',
    currency: activeCurrency,
  }).formatToParts(1)
  return parts.find((part) => part.type === 'currency')?.value ?? '₹'
}

export function formatDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function startOfToday(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export function daysUntil(iso: string): number {
  const target = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(target.getTime())) return Number.POSITIVE_INFINITY
  return Math.round((target.getTime() - startOfToday().getTime()) / 86_400_000)
}

export type Urgency = 'used' | 'archived' | 'expired' | 'soon' | 'watch' | 'fine'

export function urgencyOf(card: GiftCard): Urgency {
  if (card.status === 'archived') return 'archived'
  if (card.status === 'used') return 'used'
  const days = daysUntil(card.expiry)
  if (days < 0) return 'expired'
  if (days <= 7) return 'soon'
  if (days <= 30) return 'watch'
  return 'fine'
}

/** Money actually used off this card before its deadline — the only real "saved". */
export function savedOnCard(card: GiftCard): number {
  const expiry = new Date(`${card.expiry}T23:59:59`).getTime()
  return (card.spends ?? []).reduce((sum, spend) => {
    const at = new Date(spend.at).getTime()
    if (!Number.isFinite(at)) return sum
    if (Number.isFinite(expiry) && at > expiry) return sum
    return sum + spend.amount
  }, 0)
}

export function expiryLabel(card: GiftCard): string {
  if (card.status === 'archived') return 'Archived'
  if (card.status === 'used') return 'Used'
  const days = daysUntil(card.expiry)
  if (days < 0) return `Expired ${Math.abs(days)}d ago`
  if (days === 0) return 'Expires today'
  if (days === 1) return '1 day left'
  if (days <= 7) return `${days} days left`
  return `Exp ${formatDate(card.expiry)}`
}

export function isoIn(days: number): string {
  const date = startOfToday()
  date.setDate(date.getDate() + days)
  const m = `${date.getMonth() + 1}`.padStart(2, '0')
  const d = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

export function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `card-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
}

type Seed = {
  brand: string
  code: string
  value: number
  originalValue?: number
  days: number
  category: Category
  note?: string
  status?: 'active' | 'used'
  /** Demo cards only: the PIN printed on the card, when the sample has one. */
  pin?: string
}

const SEEDS: Seed[] = [
  {
    brand: 'Amazon',
    code: 'AMZN-4F2K-9QDX-71LP',
    value: 2500,
    originalValue: 3000,
    days: 6,
    category: 'Shopping',
    note: 'From the Diwali hamper. Use for the monitor stand.',
    pin: '4100',
  },
  {
    brand: 'Zomato',
    code: 'ZMTO-6H8J-2KLP-5RX9',
    value: 500,
    days: 3,
    category: 'Food',
    note: 'Office lunch pool.',
  },
  {
    brand: 'BookMyShow',
    code: 'BMSX-3D9F-6HJK-2WQ8',
    value: 1000,
    days: 12,
    category: 'Entertainment',
    pin: '4821',
  },
  {
    brand: 'Swiggy',
    code: 'SWGY-88PL-2QRT-0M3D',
    value: 750,
    days: 21,
    category: 'Food',
    pin: '4121',
  },
  {
    brand: 'Zepto',
    code: 'ZPTO-4Q8L-1MNP-6TVC',
    value: 100,
    days: 16,
    category: 'Groceries',
  },
  {
    brand: 'Blinkit',
    code: 'BLNK-2H6K-9QRT-4WXZ',
    value: 500,
    days: 18,
    category: 'Groceries',
  },
  {
    brand: 'Croma',
    code: 'CRMA-9Q4L-7MNP-3TVB',
    value: 5000,
    originalValue: 5000,
    days: 180,
    category: 'Electronics',
    note: 'Birthday gift from Rhea.',
    pin: '4142',
  },
  {
    brand: 'MakeMyTrip',
    code: 'MMTX-2C5V-8BNQ-4WZR',
    value: 3000,
    days: 365,
    category: 'Travel',
    note: 'Keep for the Goa trip in March.',
  },
  {
    brand: 'Nykaa',
    code: 'NYKA-7H2M-4QRP-9WXD',
    value: 800,
    days: 92,
    category: 'Beauty',
    note: 'Skincare restock — the ₹800 one from the Nykaa sale.',
    pin: '4187',
  },
  {
    brand: 'Nykaa',
    code: 'NYKA-3C9K-6TVB-1MZQ',
    value: 1250,
    days: 47,
    category: 'Beauty',
    note: 'The bigger one — keep for the perfume.',
    pin: '4204',
  },
  {
    brand: 'Flipkart',
    code: 'FLPK-8N2M-5QRT-7XCV',
    value: 1500,
    days: -4,
    category: 'Shopping',
    note: 'Missed this one — check if support will extend it.',
  },
  {
    brand: 'Starbucks',
    code: 'STBK-4J6K-9PLM-1QWE',
    value: 1000,
    days: 40,
    category: 'Food',
    status: 'used',
    note: 'Spent at the airport outlet.',
    pin: '4163',
  },
]

export function isoToday(now = new Date()): string {
  const month = `${now.getMonth() + 1}`.padStart(2, '0')
  const day = `${now.getDate()}`.padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function seedCards(): GiftCard[] {
  const people = ['Rhea', 'Mum', 'Office secret santa', 'Aman', 'HDFC rewards']
  const occasions = ['Birthday', 'Diwali', 'Thank you', 'Office', 'Cashback']
  return SEEDS.map((seed, index) => {
    const base = normalizeCard({
      id: `seed-${index + 1}`,
      brand: seed.brand,
      code: normalizeCode(seed.code),
      pin: seed.pin ?? '',
      value: seed.value,
      originalValue: seed.originalValue ?? seed.value,
      expiry: isoIn(seed.days),
      category: seed.category,
      note: seed.note ?? '',
      image: null,
      status: seed.status ?? 'active',
      addedAt: isoIn(Math.min(-1, seed.days - 20 - index)),
      spends: [],
    })
    base.receivedFrom = people[index % people.length]
    base.occasion = occasions[index % occasions.length]
    base.tags = index % 2 === 0 ? ['family'] : []
    if (index === 8) base.receivedFrom = 'Flipkart SuperCoins'
    return base
  })
}

export type NewCardInput = {
  brand: string
  code: string
  pin?: string
  /** Integer paise, always. Screens never hand over rupees. */
  value: number
  originalValue?: number
  expiry: string
  category: Category
  note?: string
  image?: string | null
  itemType?: ItemType
  source?: string
  barcodeFormat?: BarcodeFormat
  importBatch?: string
  amountUnknown?: boolean
}

/**
 * The one door a screen uses to turn typed values into a card. It stamps
 * `moneyUnit: 'paise'`, so `normalizeCard` treats the value as paise instead of
 * legacy rupees: a producer that forgets the unit is how ₹750 once became
 * ₹75,000 (the review value was already paise and got multiplied a second time).
 */
export function newCard(input: NewCardInput): GiftCard {
  const value = Math.max(0, Math.round(Number(input.value) || 0))
  return normalizeCard({
    id: makeId(),
    brand: input.brand.trim(),
    code: input.code,
    pin: (input.pin ?? '').trim(),
    value,
    originalValue: Math.max(value, Math.round(Number(input.originalValue ?? value) || 0)),
    moneyUnit: 'paise',
    expiry: input.expiry,
    category: input.category,
    note: input.note ?? '',
    image: input.image ?? null,
    status: 'active',
    addedAt: isoToday(),
    spends: [],
    itemType: input.itemType ?? 'giftcard',
    tags: [],
    source: input.source,
    barcodeFormat: input.barcodeFormat,
    importBatch: input.importBatch,
    amountUnknown: Boolean(input.amountUnknown) && value === 0,
  })
}

/** One shape for every card, whatever vintage of vault or backup it came from. */
export function normalizeCard(raw: GiftCard): GiftCard {
  const rawValue = Number(raw.value)
  const rawOriginal = Number(raw.originalValue)
  // Vaults written before money moved to integer paise carry plain rupees. They
  // are converted once, here; every write after that is in paise.
  const unit = raw.moneyUnit === 'paise' ? 1 : PAISE
  const valuePaise = Math.max(0, Math.round((Number.isFinite(rawValue) ? rawValue : 0) * unit))
  const originalPaise = Math.max(
    0,
    Math.round((Number.isFinite(rawOriginal) ? rawOriginal : 0) * unit),
  )
  const printed =
    typeof raw.codeRaw === 'string' && normalizeCode(raw.codeRaw).length > 0 ? raw.codeRaw.trim() : ''
  // `code` holds what was printed (leading zeroes, hyphens) when the source kept
  // it; matching still uses the normalised form, so old data is unaffected.
  const code = printed || normalizeCode(raw.code ?? '')
  const itemType: ItemType = ITEM_TYPE_KEYS.includes(raw.itemType as ItemType)
    ? (raw.itemType as ItemType)
    : 'giftcard'
  const barcodeFormat: BarcodeFormat =
    raw.barcodeFormat === 'qr' || raw.barcodeFormat === 'none' ? raw.barcodeFormat : 'code128'
  return {
    ...raw,
    paid: typeof raw.paid === 'number' && Number.isSafeInteger(raw.paid) && raw.paid >= 0 && raw.paid <= Math.max(originalPaise,valuePaise) ? raw.paid : undefined,
    id: raw.id || makeId(),
    brand: (raw.brand ?? '').trim(),
    code,
    codeRaw: printed || code,
    pin: typeof raw.pin === 'string' ? raw.pin.trim() : '',
    value: valuePaise,
    originalValue: Math.max(originalPaise, valuePaise),
    moneyUnit: 'paise',
    amountUnknown: Boolean(raw.amountUnknown) && valuePaise === 0,
    closeKind:
      raw.closeKind === 'unknown' ? 'unknown' : raw.closeKind === 'claim' ? 'claim' : undefined,
    expiry: typeof raw.expiry === 'string' ? raw.expiry : '',
    category: CATEGORIES.includes(raw.category) ? raw.category : 'Other',
    note: raw.note ?? '',
    image: raw.image ?? null,
    status:
      raw.status === 'used' ? 'used' : raw.status === 'archived' ? 'archived' : 'active',
    addedAt: raw.addedAt || isoToday(),
    pinned: Boolean(raw.pinned),
    spends: Array.isArray(raw.spends)
      ? raw.spends
          .filter((spend) => spend && Number(spend.amount) > 0)
          .map((spend) => ({
            id: spend.id || makeId(),
            amount: Math.max(0, Math.round((Number(spend.amount) || 0) * unit)),
            at: spend.at || new Date().toISOString(),
            note: spend.note ?? '',
          }))
      : [],
    itemType,
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((tag) => String(tag).trim()).filter(Boolean).slice(0, 8)
      : [],
    receivedFrom: raw.receivedFrom?.trim() ?? '',
    occasion: raw.occasion?.trim() ?? '',
    barcodeFormat,
    givenTo: raw.givenTo?.trim() ?? '',
    archivedAt: raw.archivedAt ?? '',
    supportUrl: raw.supportUrl ?? '',
  }
}

export function loadCards(): GiftCard[] {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return seedCards()
  const parsed: unknown = JSON.parse(raw)
  if (!Array.isArray(parsed)) throw new Error('Vault data is not a list of cards')
  const usable = parsed.filter(
    (item) =>
      item &&
      typeof (item as GiftCard).brand === 'string' &&
      typeof (item as GiftCard).code === 'string',
  ) as GiftCard[]
  if (parsed.length > 0 && usable.length === 0) {
    throw new Error('A saved card is missing its brand or code')
  }
  return usable.map(normalizeCard)
}

export function saveCards(cards: GiftCard[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards))
}
