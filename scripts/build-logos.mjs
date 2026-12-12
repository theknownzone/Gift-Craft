const si = require('/vercel/sandbox/repo/node_modules/simple-icons')
const map = {
  'Swiggy':'swiggy','Zomato':'zomato','BookMyShow':'bookmyshow','Starbucks':'starbucks','Uber':'uber',
  'Netflix':'netflix','Spotify':'spotify','YouTube':'youtube','Steam':'steam','Apple':'apple',
  'Jio':'jio','Airtel':'airtel','Nike':'nike','Adidas':'adidas','Zara':'zara','H&M':'handm',
  'IKEA':'ikea','KFC':'kfc',"McDonald's":'mcdonalds','Burger King':'burgerking','Samsung':'samsung',
  'Sony':'sony','PlayStation':'playstation','Airbnb':'airbnb','Booking.com':'bookingdotcom','PayPal':'paypal',
  'Visa':'visa','Mastercard':'mastercard','Target':'target','Google Play':'googleplay','Google':'google',
  'BigBasket':'bigbasket','Tata':'tata','Puma':'puma','Bata':'bata','OnePlus':'oneplus','Xiaomi':'xiaomi',
  'Dell':'dell','Oyo':'oyo','IndiGo':'indigo','Air India':'airindia','Dunzo':'dunzo','LG':'lg','HP':'hp',
  'Lenovo':'lenovo','Asus':'asus','Acer':'acer','Vivo':'vivo','Oppo':'oppo','Wipro':'wipro','Taco Bell':'tacobell'
}
const bySlug = new Map(Object.values(si).map((i) => [i.slug, i]))
const out = {}
for (const [name, slug] of Object.entries(map)) {
  const icon = bySlug.get(slug)
  if (!icon) { console.error('missing', name, slug); continue }
  out[name] = { hex: '#' + icon.hex, path: icon.path }
}
const body = Object.entries(out)
  .map(([name, v]) => `  ${JSON.stringify(name)}: {\n    hex: '${v.hex}',\n    path: '${v.path}',\n  },`)
  .join('\n')
const src = `// Generated from simple-icons (CC0). Regenerate with: node scripts/build-logos.mjs
export type BrandMark = { hex: string; path: string }

export const BRAND_MARKS: Record<string, BrandMark> = {
${body}
}
`
require('fs').writeFileSync('/vercel/sandbox/repo/src/lib/logos.ts', src)
console.log('wrote', Object.keys(out).length, 'marks')
