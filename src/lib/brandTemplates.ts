/** Pre-filled defaults when a brand is typed: validity window and where to check it. */
export type BrandTemplate = {
  validityDays: number
  site: string
  category?: 'Food' | 'Fashion' | 'Groceries' | 'Shopping' | 'Travel' | 'Beauty' | 'Electronics' | 'Entertainment' | 'Gaming' | 'Apps' | 'Other'
}

const YEAR = 365

export const BRAND_TEMPLATES: Record<string, BrandTemplate> = {
  amazon: { validityDays: YEAR, site: 'https://www.amazon.in' },
  flipkart: { validityDays: YEAR, site: 'https://www.flipkart.com' },
  myntra: { validityDays: YEAR, site: 'https://www.myntra.com' },
  ajio: { validityDays: YEAR, site: 'https://www.ajio.com' },
  'tata cliq': { validityDays: YEAR, site: 'https://www.tatacliq.com' },
  nykaa: { validityDays: YEAR, site: 'https://www.nykaa.com' },
  'nykaa fashion': { validityDays: YEAR, site: 'https://www.nykaa.com' },
  purplle: { validityDays: YEAR, site: 'https://www.purplle.com' },
  sephora: { validityDays: YEAR, site: 'https://www.sephora.com' },
  mamaearth: { validityDays: YEAR, site: 'https://mamaearth.in' },
  lenskart: { validityDays: YEAR, site: 'https://www.lenskart.com' },
  hnm: { validityDays: YEAR, site: 'https://www2.hm.com' },
  'h&m': { validityDays: YEAR, site: 'https://www2.hm.com' },
  zara: { validityDays: YEAR, site: 'https://www.zara.com' },
  lifestyle: { validityDays: YEAR, site: 'https://www.lifestylestores.com' },
  westside: { validityDays: YEAR, site: 'https://www.westside.com' },
  pantaloons: { validityDays: YEAR, site: 'https://www.pantaloons.com' },
  decathlon: { validityDays: YEAR, site: 'https://www.decathlon.in' },
  'reliance digital': { validityDays: YEAR, site: 'https://www.reliancedigital.in' },
  'vijay sales': { validityDays: YEAR, site: 'https://www.vijaysales.com' },
  croma: { validityDays: YEAR, site: 'https://www.croma.com' },
  firstcry: { validityDays: YEAR, site: 'https://www.firstcry.com' },
  pepperfry: { validityDays: YEAR, site: 'https://www.pepperfry.com' },
  swiggy: { validityDays: YEAR, site: 'https://www.swiggy.com' },
  zomato: { validityDays: YEAR, site: 'https://www.zomato.com' },
  blinkit: { validityDays: 180, site: 'https://blinkit.com' },
  zepto: { validityDays: 180, site: 'https://www.zeptonow.com' },
  bigbasket: { validityDays: YEAR, site: 'https://www.bigbasket.com' },
  'big basket': { validityDays: YEAR, site: 'https://www.bigbasket.com' },
  dominos: { validityDays: 180, site: 'https://www.dominos.co.in' },
  'pizza hut': { validityDays: 180, site: 'https://www.pizzahut.co.in' },
  kfc: { validityDays: 180, site: 'https://www.kfc.co.in' },
  mcdonalds: { validityDays: 180, site: 'https://www.mcdonaldsindia.com' },
  "mcdonald's": { validityDays: 180, site: 'https://www.mcdonaldsindia.com' },
  'cafe coffee day': { validityDays: YEAR, site: 'https://www.cafecoffeeday.com' },
  starbucks: { validityDays: YEAR, site: 'https://www.starbucks.in' },
  'bookmyshow': { validityDays: YEAR, site: 'https://in.bookmyshow.com' },
  pvr: { validityDays: YEAR, site: 'https://www.pvrcinemas.com' },
  inox: { validityDays: YEAR, site: 'https://www.inoxmovies.com' },
  'make my trip': { validityDays: YEAR, site: 'https://www.makemytrip.com' },
  makemytrip: { validityDays: YEAR, site: 'https://www.makemytrip.com' },
  oyo: { validityDays: YEAR, site: 'https://www.oyorooms.com' },
  irctc: { validityDays: YEAR, site: 'https://www.irctc.co.in' },
  indigo: { validityDays: YEAR, site: 'https://www.goindigo.in' },
  'air india': { validityDays: YEAR, site: 'https://www.airindia.com' },
  uber: { validityDays: YEAR, site: 'https://www.uber.com' },
  ola: { validityDays: YEAR, site: 'https://www.olacabs.com' },
  rapido: { validityDays: YEAR, site: 'https://www.rapido.bike' },
  steam: { validityDays: YEAR, site: 'https://store.steampowered.com' },
  playstation: { validityDays: YEAR, site: 'https://www.playstation.com' },
  xbox: { validityDays: YEAR, site: 'https://www.xbox.com' },
  'google play': { validityDays: YEAR, site: 'https://play.google.com' },
  apple: { validityDays: YEAR, site: 'https://www.apple.com/in' },
  spotify: { validityDays: YEAR, site: 'https://www.spotify.com' },
  netflix: { validityDays: YEAR, site: 'https://www.netflix.com' },
  'disney+ hotstar': { validityDays: YEAR, site: 'https://www.hotstar.com' },
  hotstar: { validityDays: YEAR, site: 'https://www.hotstar.com' },
  zee5: { validityDays: YEAR, site: 'https://www.zee5.com' },
  sonyliv: { validityDays: YEAR, site: 'https://www.sonyliv.com' },
  'tata neu': { validityDays: YEAR, site: 'https://www.tataneu.com' },
  'hdfc': { validityDays: YEAR, site: 'https://www.hdfcbank.com' },
}

export function templateFor(brand: string): BrandTemplate | null {
  const needle = brand.trim().toLowerCase()
  if (!needle) return null
  return BRAND_TEMPLATES[needle] ?? BRAND_TEMPLATES[needle.replace(/\s+/g, '')] ?? null
}

/** Somewhere to ask for an extension, filled into the polite email. */
export function supportSiteFor(brand: string): string {
  return templateFor(brand)?.site ?? ''
}
