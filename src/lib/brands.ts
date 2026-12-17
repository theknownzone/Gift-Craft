import type { Category } from '../types'
import { BRAND_MARKS } from './logos.ts'

export type BrandEntry = {
  name: string
  aliases: string[]
  category: Category
  color: string
}

/**
 * Brand shelf. `aliases` are what actually appears on a card screenshot or in a
 * voucher mail, lowercased, including the spelling OCR tends to produce.
 */
export const BRANDS: BrandEntry[] = [
  { name: 'Amazon', aliases: ['amazon pay', 'amazon', 'amzn'], category: 'Shopping', color: '#e68600' },
  { name: 'Flipkart', aliases: ['flipkart', 'flip kart', 'fkart'], category: 'Shopping', color: '#2874f0' },
  { name: 'Myntra', aliases: ['myntra', 'myntra fashion'], category: 'Fashion', color: '#e6306b' },
  { name: 'Ajio', aliases: ['ajio', 'ajio luxe'], category: 'Fashion', color: '#c9a227' },
  { name: 'Tata Cliq', aliases: ['tata cliq', 'tatacliq', 'tata cliq luxury'], category: 'Fashion', color: '#5b3fa8' },
  { name: 'Nykaa', aliases: ['nykaa', 'nykaa fashion', 'nykaa beauty', 'nyka'], category: 'Beauty', color: '#e0218a' },
  { name: 'Meesho', aliases: ['meesho', 'meeshu'], category: 'Shopping', color: '#9b2c8f' },
  { name: 'Snapdeal', aliases: ['snapdeal', 'snap deal'], category: 'Shopping', color: '#e4002b' },
  { name: 'Lifestyle', aliases: ['lifestyle', 'lifestyle stores'], category: 'Fashion', color: '#e50033' },
  { name: 'Shoppers Stop', aliases: ['shoppers stop', 'shoppersstop'], category: 'Fashion', color: '#c8102e' },
  { name: 'Westside', aliases: ['westside'], category: 'Fashion', color: '#1a1a1a' },
  { name: 'Lenskart', aliases: ['lenskart', 'lens kart'], category: 'Fashion', color: '#00b8a9' },
  { name: 'Croma', aliases: ['croma', 'croma electronics'], category: 'Electronics', color: '#5aa92a' },
  { name: 'Reliance Digital', aliases: ['reliance digital', 'reliance'], category: 'Electronics', color: '#0057b8' },
  { name: 'Vijay Sales', aliases: ['vijay sales', 'vijaysales'], category: 'Electronics', color: '#e11d48' },
  { name: 'Decathlon', aliases: ['decathlon', 'decathalon'], category: 'Fashion', color: '#0082c3' },
  { name: 'Nike', aliases: ['nike'], category: 'Fashion', color: '#111111' },
  { name: 'Adidas', aliases: ['adidas'], category: 'Fashion', color: '#111111' },
  { name: 'Puma', aliases: ['puma'], category: 'Fashion', color: '#1c1c1c' },
  { name: 'Bata', aliases: ['bata', 'bata shoes'], category: 'Fashion', color: '#d0021b' },
  { name: 'IKEA', aliases: ['ikea'], category: 'Shopping', color: '#0058a3' },
  { name: 'H&M', aliases: ['h&m', 'hm stores', 'h and m'], category: 'Fashion', color: '#e50010' },
  { name: 'Zara', aliases: ['zara'], category: 'Fashion', color: '#111111' },
  { name: 'Uniqlo', aliases: ['uniqlo'], category: 'Fashion', color: '#ff0000' },
  { name: 'Samsung', aliases: ['samsung'], category: 'Electronics', color: '#1428a0' },
  { name: 'Sony', aliases: ['sony', 'sony centre'], category: 'Electronics', color: '#111111' },
  { name: 'Xiaomi', aliases: ['xiaomi', 'mi store', 'redmi'], category: 'Electronics', color: '#ff6900' },
  { name: 'OnePlus', aliases: ['oneplus', 'one plus'], category: 'Electronics', color: '#eb0028' },
  { name: 'Dell', aliases: ['dell'], category: 'Electronics', color: '#007db8' },
  { name: 'HP', aliases: ['hp store', 'hewwlett'], category: 'Electronics', color: '#0096d6' },
  { name: 'Lenovo', aliases: ['lenovo'], category: 'Electronics', color: '#e2231a' },
  { name: 'Asus', aliases: ['asus'], category: 'Electronics', color: '#00539b' },
  { name: 'Acer', aliases: ['acer'], category: 'Electronics', color: '#83b81a' },
  { name: 'LG', aliases: ['lg electronics', 'lg store'], category: 'Electronics', color: '#a50034' },
  { name: 'Boat', aliases: ['boat lifestyle', 'boAt'], category: 'Electronics', color: '#111111' },
  { name: 'Tanishq', aliases: ['tanishq', 'titan'], category: 'Shopping', color: '#a67c2e' },
  { name: 'Tata', aliases: ['tata neu', 'tata neu card'], category: 'Shopping', color: '#486aae' },

  { name: 'Swiggy', aliases: ['swiggy', 'instamart', 'swiggy instamart', 'swiggy money'], category: 'Food', color: '#fc8019' },
  { name: 'Zomato', aliases: ['zomato', 'zomato gold'], category: 'Food', color: '#e23744' },
  { name: 'BigBasket', aliases: ['bigbasket', 'big basket', 'bb daily'], category: 'Groceries', color: '#84c225' },
  { name: 'Blinkit', aliases: ['blinkit', 'blink it', 'grofers'], category: 'Groceries', color: '#f8cb46' },
  { name: 'Zepto', aliases: ['zepto'], category: 'Groceries', color: '#6b21a8' },
  { name: 'Starbucks', aliases: ['starbucks', 'starbucks card'], category: 'Food', color: '#006241' },
  { name: "McDonald's", aliases: ["mcdonald's", 'mcdonalds', 'mcd'], category: 'Food', color: '#da291c' },
  { name: 'KFC', aliases: ['kfc'], category: 'Food', color: '#e4002b' },
  { name: 'Burger King', aliases: ['burger king'], category: 'Food', color: '#d62300' },
  { name: "Domino's", aliases: ["domino's", 'dominos', 'domino pizza'], category: 'Food', color: '#0b6cb0' },
  { name: 'Pizza Hut', aliases: ['pizza hut', 'pizzahut'], category: 'Food', color: '#c8102e' },
  { name: 'Subway', aliases: ['subway'], category: 'Food', color: '#009e60' },
  { name: 'Taco Bell', aliases: ['taco bell'], category: 'Food', color: '#702082' },
  { name: 'Cafe Coffee Day', aliases: ['cafe coffee day', 'ccd'], category: 'Food', color: '#8b1a1a' },
  { name: 'Chaayos', aliases: ['chaayos', 'chai point'], category: 'Food', color: '#b8860b' },
  { name: 'Barbeque Nation', aliases: ['barbeque nation', 'bar b que'], category: 'Food', color: '#b91c1c' },
  { name: 'Haldirams', aliases: ['haldiram', 'haldirams'], category: 'Food', color: '#d97706' },

  { name: 'MakeMyTrip', aliases: ['makemytrip', 'make my trip', 'mmt'], category: 'Travel', color: '#eb2226' },
  { name: 'Cleartrip', aliases: ['cleartrip', 'clear trip'], category: 'Travel', color: '#2563eb' },
  { name: 'Goibibo', aliases: ['goibibo', 'go ibibo'], category: 'Travel', color: '#f97316' },
  { name: 'Yatra', aliases: ['yatra'], category: 'Travel', color: '#c2185b' },
  { name: 'Ixigo', aliases: ['ixigo', 'i xigo'], category: 'Travel', color: '#1d4ed8' },
  { name: 'IRCTC', aliases: ['irctc'], category: 'Travel', color: '#0f766e' },
  { name: 'RedBus', aliases: ['redbus', 'red bus'], category: 'Travel', color: '#b91c1c' },
  { name: 'Uber', aliases: ['uber', 'uber cash'], category: 'Travel', color: '#111111' },
  { name: 'Ola', aliases: ['ola cabs', 'ola money', 'olacabs'], category: 'Travel', color: '#facc15' },
  { name: 'Rapido', aliases: ['rapido'], category: 'Travel', color: '#f8c300' },
  { name: 'IndiGo', aliases: ['indigo airline', 'goindigo'], category: 'Travel', color: '#0b2b6b' },
  { name: 'Air India', aliases: ['air india'], category: 'Travel', color: '#c8102e' },
  { name: 'Oyo', aliases: ['oyo rooms', 'oyo life'], category: 'Travel', color: '#e4002b' },
  { name: 'Airbnb', aliases: ['airbnb'], category: 'Travel', color: '#ff385c' },
  { name: 'Booking.com', aliases: ['booking.com', 'booking com'], category: 'Travel', color: '#003580' },

  { name: 'BookMyShow', aliases: ['bookmyshow', 'book my show', 'bms'], category: 'Entertainment', color: '#c4242b' },
  { name: 'Netflix', aliases: ['netflix'], category: 'Entertainment', color: '#e50914' },
  { name: 'Spotify', aliases: ['spotify'], category: 'Entertainment', color: '#1db954' },
  { name: 'YouTube', aliases: ['youtube premium', 'youtube'], category: 'Entertainment', color: '#ff0000' },
  { name: 'Google Play', aliases: ['google play', 'play store', 'google play gift', 'playstore'], category: 'Apps', color: '#01875f' },
  { name: 'Prime Video', aliases: ['prime video', 'amazon prime'], category: 'Entertainment', color: '#00a8e1' },
  { name: 'Disney+ Hotstar', aliases: ['hotstar', 'disney+ hotstar', 'jiohotstar'], category: 'Entertainment', color: '#1f80e0' },
  { name: 'Zee5', aliases: ['zee5', 'zee 5'], category: 'Entertainment', color: '#8230c6' },
  { name: 'SonyLIV', aliases: ['sonyliv', 'sony liv'], category: 'Entertainment', color: '#f5a623' },
  { name: 'Steam', aliases: ['steam wallet', 'steam'], category: 'Gaming', color: '#171a21' },
  { name: 'PlayStation', aliases: ['playstation', 'playstation network', 'psn'], category: 'Gaming', color: '#003791' },
  { name: 'Apple', aliases: ['apple store', 'app store', 'itunes', 'apple gift'], category: 'Apps', color: '#111111' },
  { name: 'Xbox', aliases: ['xbox', 'xbox live', 'xbox game pass'], category: 'Gaming', color: '#107c10' },
  { name: 'Nintendo', aliases: ['nintendo', 'eshop', 'nintendo eshop'], category: 'Gaming', color: '#e60012' },
  { name: 'Epic Games', aliases: ['epic games', 'epic store', 'fortnite', 'v-bucks', 'vbucks'], category: 'Gaming', color: '#2a2a2a' },
  { name: 'Roblox', aliases: ['roblox', 'robux'], category: 'Gaming', color: '#e2231a' },
  { name: 'Free Fire', aliases: ['free fire', 'garena', 'freefire diamonds'], category: 'Gaming', color: '#f26522' },
  { name: 'Razer Gold', aliases: ['razer gold', 'razer'], category: 'Gaming', color: '#44d62c' },
  { name: 'Riot Games', aliases: ['riot games', 'valorant', 'league of legends'], category: 'Gaming', color: '#d13639' },
  { name: 'Amazon Appstore', aliases: ['amazon appstore', 'amazon coins'], category: 'Apps', color: '#e68600' },

  { name: 'Purplle', aliases: ['purplle', 'purple beauty'], category: 'Beauty', color: '#7c3aed' },
  { name: 'Sephora', aliases: ['sephora'], category: 'Beauty', color: '#111111' },
  { name: 'Body Shop', aliases: ['the body shop', 'body shop'], category: 'Beauty', color: '#0b6e4f' },

  { name: 'Paytm', aliases: ['paytm', 'paytm gift'], category: 'Other', color: '#00baf2' },
  { name: 'PhonePe', aliases: ['phonepe', 'phone pe'], category: 'Other', color: '#5f259f' },
  { name: 'Google Pay', aliases: ['google pay', 'gpay'], category: 'Other', color: '#4285f4' },
  { name: 'Cred', aliases: ['cred'], category: 'Other', color: '#111111' },
  { name: 'Groww', aliases: ['groww'], category: 'Other', color: '#00d09c' },
  { name: 'Visa', aliases: ['visa prepaid', 'visa gift'], category: 'Other', color: '#1a1f71' },
  { name: 'Mastercard', aliases: ['mastercard', 'master card'], category: 'Other', color: '#eb001b' },
  { name: 'PayPal', aliases: ['paypal'], category: 'Other', color: '#003087' },
]

const BY_NAME = new Map(BRANDS.map((brand) => [brand.name.toLowerCase(), brand]))

const BY_ALIAS = new Map(BRANDS.flatMap(brand =>
  brand.aliases.map(alias => [alias.trim().toLowerCase(), brand] as const)
))

export function findBrand(name: string): BrandEntry | undefined {
  const needle = name.trim().toLowerCase()
  if (!needle) return undefined
  return BY_NAME.get(needle) ?? BY_ALIAS.get(needle)
}

export function brandColor(brand: string): string {
  return findBrand(brand)?.color ?? '#6b6156'
}

export function hasMark(name: string): boolean {
  return Boolean(findBrand(name) && BRAND_MARKS[findBrand(name)!.name])
}

/** Everything a datalist needs: canonical names only. */
export const BRAND_NAMES = BRANDS.map((brand) => brand.name)
