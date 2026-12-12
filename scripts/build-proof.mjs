import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const outDir = join(root, 'proof')
mkdirSync(outDir, { recursive: true })

const covers = [
  ['blinkit', 'Blinkit', '#f6bb33', '••3107', '₹500', '18 days left'],
  ['zepto', 'Zepto', '#9b6deb', '••6620', '₹100', '16 days left'],
  ['swiggy', 'Swiggy', '#f97316', '••5678', '₹750', '21 days left'],
  ['bookmyshow', 'BookMyShow', '#d93b45', '••9900', '₹1,000', '12 days left'],
  ['zomato', 'Zomato', '#d93a46', '••5RX9', '₹500', '3 days left'],
  ['croma', 'Croma', '#74d39a', '••4410', '₹5,000', '180 days left'],
  ['makemytrip', 'MakeMyTrip', '#ff9f5a', '••8807', '₹3,000', '365 days left'],
  ['amazon', 'Amazon', '#d9a268', '••71LP', '₹2,500', '6 days left'],
  ['flipkart', 'Flipkart', '#3d8be0', '••1122', '₹0', 'lapsed'],
  ['starbucks', 'Starbucks', '#2f7d5b', '••2003', '₹0', 'used'],
  ['myntra', 'Myntra', '#f2638f', '••4482', '₹1,200', '46 days left'],
  ['nykaa', 'Nykaa', '#c77be0', '••7710', '₹800', '93 days left'],
  ['bigbasket', 'BigBasket', '#6fcb8c', '••2011', '₹600', '24 days left'],
  ['lenskart', 'Lenskart', '#5fa8e8', '••3390', '₹900', '40 days left'],
  ['cat-food', 'Category · Food', '#f5b860', '••0000', '₹250', 'unknown'],
  ['cat-shopping', 'Category · Shopping', '#c3b4ee', '••0000', '₹250', 'unknown'],
  ['cat-travel', 'Category · Travel', '#7dbef2', '••0000', '₹250', 'unknown'],
  ['cat-entertainment', 'Category · Entertainment', '#f58aa5', '••0000', '₹250', 'unknown'],
  ['cat-gaming', 'Category · Gaming', '#6fd3ac', '••0000', '₹250', 'unknown'],
  ['cat-apps', 'Category · Apps', '#a98ceb', '••0000', '₹250', 'unknown'],
  ['cat-beauty', 'Category · Beauty', '#f79c93', '••0000', '₹250', 'unknown'],
  ['cat-other', 'Category · Other', '#dec6a0', '••0000', '₹250', 'unknown'],
]

/** The artwork is plain markup, so the sheet inlines it at the right offset. */
function art(slug) {
  const raw = readFileSync(join(root, 'public', 'covers', `${slug}.svg`), 'utf8')
  const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
  return inner
}

/** Keeps the merchant plate inside its own cover, however long the name. */
function plate(name, tail, cellW) {
  const max = cellW - 24
  const textW = (label) => 22 + label.length * 8.9 + 8 + tail.length * 6.2
  let label = name
  while (label.length > 4 && textW(label) > max) label = label.slice(0, -1)
  if (label !== name) label = `${label.slice(0, -1)}…`
  return { label, w: Math.min(max, textW(label)), tailX: 22 + label.length * 8.9 }
}

function buildSheet({ out, covers: list, cellW, cols, title, subtitle, meta }) {
  const cellH = Math.round((cellW * 220) / 390)
  const scale = cellW / 390
  const gap = cellW < 250 ? 18 : 26
  const pad = 26
  const foot = meta ? (cellW < 250 ? 44 : 62) : 10
  const rows = Math.ceil(list.length / cols)
  const width = pad * 2 + cols * cellW + (cols - 1) * gap
  const height = pad + 62 + rows * (cellH + foot) + (rows - 1) * gap + pad
  const fontSize = cellW < 250 ? 15 : 17

  let body = ''
  list.forEach(([slug, name, tint, tail, amount, due], index) => {
    const col = index % cols
    const row = Math.floor(index / cols)
    const x = pad + col * (cellW + gap)
    const y = pad + 62 + row * (cellH + foot + gap)
    const namePlate = plate(name, tail, cellW)
    body += `
  <g transform="translate(${x} ${y})">
    <clipPath id="clip-${out}-${slug}"><rect width="${cellW}" height="${cellH}" rx="18" /></clipPath>
    <g clip-path="url(#clip-${out}-${slug})">
      <rect width="${cellW}" height="${cellH}" fill="${tint}" />
      <rect width="${cellW}" height="${cellH}" fill="url(#gloss)" />
      <pattern id="dots-${out}-${slug}" width="4" height="4" patternUnits="userSpaceOnUse">
        <circle cx=".7" cy=".7" r=".7" fill="#141110" opacity=".3" />
      </pattern>
      <g transform="scale(${scale})">${art(slug)}</g>
      <rect width="${cellW}" height="${cellH}" fill="url(#dots-${out}-${slug})" />
    </g>
    <rect x=".75" y=".75" width="${cellW - 1.5}" height="${cellH - 1.5}" rx="17.5" fill="none" stroke="#1a1512" stroke-width="1.5" />
    <g transform="translate(12 ${cellH - 12})">
      <rect x="0" y="-34" width="${namePlate.w}" height="34" rx="17" fill="#fffaf2" stroke="#1a1512" stroke-width="1.5" />
      <clipPath id="plate-${out}-${slug}"><rect x="1" y="-33" width="${namePlate.w - 2}" height="32" rx="16" /></clipPath>
      <g clip-path="url(#plate-${out}-${slug})">
        <text x="12" y="-12" font-family="Gabarito, system-ui, sans-serif" font-size="${fontSize}" font-weight="700" fill="#1a1512">${namePlate.label}</text>
        <text x="${namePlate.tailX}" y="-12" font-family="ui-monospace, monospace" font-size="10" font-weight="600" fill="#6a5544">${tail}</text>
      </g>
    </g>
    ${
      meta
        ? `<g transform="translate(0 ${cellH + 14})">
      <text x="0" y="10" font-family="ui-monospace, monospace" font-size="9.5" letter-spacing="1.2" font-weight="600" fill="#6a5544">BALANCE</text>
      <text x="0" y="32" font-family="Gabarito, system-ui, sans-serif" font-size="${cellW < 250 ? 21 : 24}" font-weight="800" fill="#1a1512">${amount}</text>
      <text x="${cellW * 0.58}" y="10" font-family="ui-monospace, monospace" font-size="9.5" letter-spacing="1.2" font-weight="600" fill="#6a5544">EXPIRY</text>
      <text x="${cellW * 0.58}" y="32" font-family="system-ui, sans-serif" font-size="${cellW < 250 ? 13 : 15}" font-weight="700" fill="#1a1512">${due}</text>
    </g>`
        : ''
    }
  </g>`
  })

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMinYMin meet">
  <defs>
    <linearGradient id="gloss" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".3" />
      <stop offset=".46" stop-color="#ffffff" stop-opacity="0" />
      <stop offset="1" stop-color="#141110" stop-opacity=".26" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="#faf6f0" />
  <text x="${pad}" y="${pad + 18}" font-family="Gabarito, system-ui, sans-serif" font-size="24" font-weight="800" fill="#1a1512" letter-spacing="-.6">${title}</text>
  <text x="${pad}" y="${pad + 38}" font-family="ui-monospace, monospace" font-size="10.5" letter-spacing="1.6" fill="#6a5544">${subtitle}</text>
  ${body}
</svg>`
  writeFileSync(join(outDir, out), svg)
  return `${out} ${width}x${height}`
}

const six = covers.filter(([slug]) => ['zomato', 'swiggy', 'amazon', 'flipkart', 'bookmyshow', 'starbucks'].includes(slug))
const sixOrder = ['zomato', 'swiggy', 'amazon', 'flipkart', 'bookmyshow', 'starbucks']
six.sort((a, b) => sixOrder.indexOf(a[0]) - sixOrder.indexOf(b[0]))

console.log(
  buildSheet({
    out: 'covers-six.svg',
    covers: six,
    cellW: 390,
    cols: 2,
    title: 'Six counter covers',
    subtitle: 'CARD CRATE · EACH COVER AT ITS REAL 390PX PHONE WIDTH · ONE INK LINE, ONE GROUND SHADOW',
    meta: true,
  }),
)
console.log(
  buildSheet({
    out: 'covers.svg',
    covers,
    cellW: 173,
    cols: 4,
    title: 'Every merchant, one frame',
    subtitle: 'CARD CRATE · DRAWN AT 173PX FOLDER SIZE · ONE INK LINE',
    meta: true,
  }),
)

/* --- the zip, as sound: same parameters as src/lib/feedback.ts ------------- */
const RATE = 44100
const total = 3.2
const frames = Math.floor(RATE * total)
const buffer = new Float32Array(frames)
let brown = 0
const white = () => Math.random() * 2 - 1

function addNoise(start, length, level, hp) {
  const from = Math.floor(start * RATE)
  const count = Math.floor(length * RATE)
  let last = 0
  for (let i = 0; i < count; i += 1) {
    const at = from + i
    if (at >= frames) break
    const w = white()
    const value = w - last * (1 - hp)
    last = w
    buffer[at] += value * level * Math.exp((-i / count) * 5)
  }
}

function addTone(start, length, from, to, level) {
  const first = Math.floor(start * RATE)
  const count = Math.floor(length * RATE)
  let phase = 0
  for (let i = 0; i < count; i += 1) {
    const at = first + i
    if (at >= frames) break
    const t = i / count
    const freq = from + (to - from) * t
    phase += (2 * Math.PI * freq) / RATE
    buffer[at] += Math.tanh(Math.sin(phase) * 1.4) * level * (1 - t) ** 2
  }
}

function bed(start, length, level, cutoff) {
  const first = Math.floor(start * RATE)
  const count = Math.floor(length * RATE)
  for (let i = 0; i < count; i += 1) {
    const at = first + i
    if (at >= frames) break
    brown = (brown + 0.02 * white()) / 1.02
    const edge = Math.min(1, i / 240, (count - i) / 240)
    buffer[at] += (brown * 3.4 + white() * 0.3) * level * edge * (cutoff / 4000)
  }
}

/* 1. tap: one short zip, metal stop. */
bed(0.05, 0.09, 0.35, 2600)
addNoise(0.05, 0.05, 0.5, 0.55)
addNoise(0.1, 0.06, 0.45, 0.5)
addTone(0.13, 0.09, 1750, 880, 0.28)

/* 2. slow drag: spaced teeth, quiet bed, 0.9 s. */
bed(0.42, 0.9, 0.16, 1800)
for (let i = 0; i < 9; i += 1) addNoise(0.44 + i * 0.095, 0.032, 0.42, 0.62)

/* 3. pause: finger still, nothing but the bed fading out. */
bed(1.36, 0.42, 0.02, 1200)

/* 4. fast drag: dense chatter, louder bed, 0.45 s, then metal. */
bed(1.9, 0.45, 0.3, 3200)
for (let i = 0; i < 14; i += 1) addNoise(1.9 + i * 0.03, 0.024, 0.3, 0.55)
addTone(2.38, 0.1, 1750, 880, 0.3)

/* 5. tail, so the file ends in silence rather than a click. */
let peak = 0
for (let i = 0; i < frames; i += 1) peak = Math.max(peak, Math.abs(buffer[i]))
const scale = peak > 0 ? 0.82 / peak : 1
const pcm = Buffer.alloc(44 + frames * 2)
pcm.write('RIFF', 0)
pcm.writeUInt32LE(36 + frames * 2, 4)
pcm.write('WAVE', 8)
pcm.write('fmt ', 12)
pcm.writeUInt32LE(16, 16)
pcm.writeUInt16LE(1, 20)
pcm.writeUInt16LE(1, 22)
pcm.writeUInt32LE(RATE, 24)
pcm.writeUInt32LE(RATE * 2, 28)
pcm.writeUInt16LE(2, 32)
pcm.writeUInt16LE(16, 34)
pcm.write('data', 36)
pcm.writeUInt32LE(frames * 2, 40)
for (let i = 0; i < frames; i += 1) {
  const sample = Math.max(-1, Math.min(1, buffer[i] * scale))
  pcm.writeInt16LE(Math.round(sample * 32767), 44 + i * 2)
}
writeFileSync(join(outDir, 'zip-gestures.wav'), pcm)

console.log(`proof/zip-gestures.wav ${(pcm.length / 1024).toFixed(0)} kB, ${total}s`)
