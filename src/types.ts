export type CardStatus = 'active' | 'used' | 'archived'

export type Category =
  | 'Food'
  | 'Fashion'
  | 'Groceries'
  | 'Shopping'
  | 'Travel'
  | 'Beauty'
  | 'Electronics'
  | 'Entertainment'
  | 'Gaming'
  | 'Apps'
  | 'Other'

export const CATEGORIES: Category[] = [
  'Food',
  'Fashion',
  'Groceries',
  'Shopping',
  'Travel',
  'Beauty',
  'Electronics',
  'Entertainment',
  'Gaming',
  'Apps',
  'Other',
]

/** Beyond gift cards: everything with a code and a deadline fits the crate. */
export type ItemType =
  | 'giftcard'
  | 'coupon'
  | 'voucher'
  | 'credit'
  | 'loyalty'
  | 'warranty'
  | 'subscription'

export type ItemMeta = {
  label: string
  short: string
  /** What the "amount" field means for this item type. */
  amountLabel: string
  /** The primary action on a card of this type. */
  action: string
}

export const ITEM_TYPES: Record<ItemType, ItemMeta> = {
  giftcard: { label: 'Gift card', short: 'CARD', amountLabel: 'Balance', action: 'Copy code' },
  coupon: { label: 'Coupon', short: 'COUPON', amountLabel: 'Saving', action: 'Copy code' },
  voucher: { label: 'Voucher', short: 'VOUCHER', amountLabel: 'Value', action: 'Copy code' },
  credit: { label: 'Store credit', short: 'CREDIT', amountLabel: 'Credit left', action: 'Copy code' },
  loyalty: { label: 'Loyalty points', short: 'POINTS', amountLabel: 'Points', action: 'Copy number' },
  warranty: { label: 'Warranty', short: 'WARRANTY', amountLabel: 'Value covered', action: 'Copy serial' },
  subscription: {
    label: 'Subscription',
    short: 'RENEWAL',
    amountLabel: 'Paid',
    action: 'Copy account',
  },
}

export const ITEM_TYPE_KEYS = Object.keys(ITEM_TYPES) as ItemType[]

export type BarcodeFormat = 'code128' | 'qr' | 'none'

/** One amount taken off a card's balance, kept as a receipt. */
export type Spend = {
  id: string
  amount: number
  at: string
  note: string
}

export interface GiftCard {
  id: string
  brand: string
  code: string
  /** Optional PIN printed next to the code on many gift cards. */
  pin: string
  value: number
  paid?: number
  originalValue: number
  expiry: string
  category: Category
  note: string
  image: string | null
  status: CardStatus
  addedAt: string
  /** Older cards and backups may not carry a spend log. */
  spends?: Spend[]

  /** Everything below is optional so old vaults keep loading untouched. */
  itemType?: ItemType
  tags?: string[]
  receivedFrom?: string
  occasion?: string
  barcodeFormat?: BarcodeFormat
  /** Name of the person this card was handed to, once it has left the crate. */
  givenTo?: string
  /** Set when the record was archived rather than deleted. */
  archivedAt?: string
  /** Pinned cards are kept at the top of every shelf order. */
  pinned?: boolean
  /** Brand support page for expiry extensions. */
  supportUrl?: string
  /** The code exactly as it was printed, before matching normalisation. */
  codeRaw?: string
  /** Where the voucher came from (Magicpin, a shop, a gift). Not the merchant. */
  source?: string
  /** True only when the voucher says it never expires; '' expiry stays unknown. */
  noExpiry?: boolean
  /** Import batch that created this card, for undo-in-one-tap. */
  importBatch?: string
  /**
   * Money in the vault is integer paise. Records written before the switch carry
   * no marker and are converted once, on read.
   */
  moneyUnit?: 'paise'
  /**
   * How a card left the wallet. 'claim' means the remaining balance was recorded
   * as spend; 'unknown' means it was closed without knowing what the merchant
   * took, so that money never pretends to be confirmed spending.
   */
  closeKind?: 'claim' | 'unknown'
  /** A checkout page the user saved or a curated merchant link confirmed. */
  redemptionUrl?: string
  /** Where `redemptionUrl` came from. Never inferred from the code. */
  redemptionUrlSource?: 'merchant' | 'user'
  /**
   * The import had no readable amount, so `value: 0` means "not known yet",
   * not "spent". Display must say "Balance unknown" rather than ₹0.
   */
  amountUnknown?: boolean
}

export type View = 'all' | 'soon' | 'expired' | 'used' | 'archived'
export type SortKey = 'expiry' | 'recent' | 'value' | 'brand'
export type Page = 'home' | 'shelf' | 'insights' | 'settings'

export type Currency = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED'

export type Language = 'en' | 'hi'

export type AccentId = 'brick' | 'teal' | 'violet' | 'forest'

export type Settings = {
  currency: Currency
  language: Language
  theme: 'light' | 'dark'
  accent: AccentId
  shakeCover?: boolean
  widget?: boolean
  privacyMode?: boolean
  reduceMotion: boolean
  sounds: boolean
  haptics: boolean
  reminderDays: number[]
  quietHours: { from: number; to: number } | null
  notifications: boolean
  demoLoaded?: boolean
  onboarded?: boolean
  unboxed?: boolean
}
