import { findBrand } from '../lib/brands.ts'
import { BRAND_MARKS } from '../lib/logos.ts'
import { brandColor, monogram } from '../lib/cards'

/**
 * Logos whose path is a wordmark: drawn inside a 24 × 24 box but only about
 * five units tall, so a square tile shrinks the letters to a smudge. The box
 * below crops to the drawn band so the wordmark can use the tile's full width.
 */
const WORDMARK_BOX: Record<string, { y: number; h: number; w: number }> = {
  Zomato: { y: 9.4, h: 5.1, w: 24 },
}

/** True when the brand's logo is a wide wordmark, so the tile needs to be wide. */
export function isWordmark(brand: string): boolean {
  const entry = findBrand(brand)
  return Boolean(entry && !localIcons[entry.name] && WORDMARK_BOX[entry.name])
}

function contrastWithWhite(r: number, g: number, b: number): number {
  const channel = (value: number) => {
    const scaled = value / 255
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  return 1.05 / (luminance + 0.05)
}

/** Darkens a brand colour until white initials on it clear 4.6:1. */
export function readablePlate(hex: string): string {
  const clean = hex.replace('#', '')
  let r = parseInt(clean.slice(0, 2), 16)
  let g = parseInt(clean.slice(2, 4), 16)
  let b = parseInt(clean.slice(4, 6), 16)
  if ([r, g, b].some((value) => Number.isNaN(value))) return hex
  let guard = 0
  while (contrastWithWhite(r, g, b) < 4.6 && guard < 60) {
    r = Math.round(r * 0.92)
    g = Math.round(g * 0.92)
    b = Math.round(b * 0.92)
    guard++
  }
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, '0')).join('')}`
}

type Props = {
  brand: string
  size?: number
  className?: string
}

/** Marks drawn here because the icon sets dropped these trademarks. */
function HandMark({ brand, size }: { brand: string; size: number }) {
  const box = size * 0.7
  if (brand === 'Amazon') {
    return (
      <svg viewBox="0 0 24 24" width={box} height={box} aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#fff8ee" stroke="#0f1111" strokeWidth="1.2" />
        <circle cx="10.7" cy="11.8" r="3.5" fill="none" stroke="#0f1111" strokeWidth="1.7" />
        <path d="M14.2 8.3v7" stroke="#0f1111" strokeWidth="1.7" strokeLinecap="round" fill="none" />
        <path
          d="M4.6 17.6c4.6 2.6 10.6 2.8 15.2.4"
          stroke="#ff9900"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M19.2 15.9l1.9 1.7-2.6.3z" fill="#ff9900" />
      </svg>
    )
  }
  if (brand === 'Myntra') {
    return (
      <svg viewBox="0 0 24 24" width={box} height={box} aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#111111" />
        <path d="M5 18V6h3l4 7 4-7h3v12h-2.6v-7.4L12.6 18h-1.2L7.6 10.6V18z" fill="#ff3f6c" />
      </svg>
    )
  }
  if (brand === 'Nykaa') {
    return (
      <svg viewBox="0 0 24 24" width={box} height={box} aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#e0218a" />
        <path d="M6 18V6h2.8l6.4 8V6H18v12h-2.8L8.8 10v8z" fill="#ffffff" />
      </svg>
    )
  }
  if (brand === 'Flipkart') {
    return (
      <svg viewBox="0 0 24 24" width={box} height={box} aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#2874f0" />
        <rect x="8.6" y="5.2" width="7" height="2.5" rx="1.25" fill="#ffe11b" />
        <rect x="10.9" y="5.2" width="2.5" height="13.4" rx="1.25" fill="#ffe11b" />
        <rect x="8.6" y="10.8" width="5.6" height="2.3" rx="1.15" fill="#ffe11b" />
        <rect x="15.4" y="15.4" width="3" height="3" rx="1" fill="#ffe11b" transform="rotate(45 16.9 16.9)" />
      </svg>
    )
  }
  if (brand === 'Croma') {
    return (
      <svg viewBox="0 0 24 24" width={box} height={box} aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#00b04f" />
        <path
          d="M14.7 9.5a4.3 4.3 0 1 0 0 6.6"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="18.6" cy="16.4" r="1.7" fill="#ffd426" />
      </svg>
    )
  }
  if (brand === 'MakeMyTrip') {
    return (
      <svg viewBox="0 0 24 24" width={box} height={box} aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#2b6cb0" />
        <path d="M5 17V8l3.6 4.6L12 8l3.4 4.6L19 8v9" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="19" cy="18.6" r="1.9" fill="#f7941d" />
      </svg>
    )
  }
  if (brand === 'Blinkit') {
    // Their own "b", from the official wordmark (blinkit.com), on the brand
    // yellow: the wordmark itself is 3.8:1 wide and turns to mush in a square
    // tile, which is how Blinkit kept rendering as the initials "BL".
    return (
      <svg viewBox="0 0 24 24" width={box} height={box} aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#f8cb46" />
        <g transform="translate(5.6 3.2) scale(0.29)">
          <path
            d="M28.7,14.4c3.9,0,7.3,1,10.3,2.9c3.1,1.9,5.5,4.6,7.2,8.1c1.7,3.3,2.5,7.3,2.5,11.8c0,4.4-0.8,8.3-2.5,11.8 c-1.7,3.5-4,6.2-7.1,8.1c-3.1,2-6.6,3-10.4,3c-2.8,0-5.5-0.6-7.9-1.7c-2.5-1.2-4.6-2.8-6.4-4.9V59H0V0h14.4v20.9 c1.8-2.1,3.9-3.7,6.4-4.8C23.2,14.9,25.9,14.4,28.7,14.4z M24.4,48.1c2,0,3.9-0.5,5.5-1.4c1.6-0.9,2.9-2.2,3.8-3.9 c0.9-1.6,1.4-3.5,1.4-5.6c0-2.1-0.5-3.9-1.4-5.6c-0.9-1.7-2.2-3-3.8-3.9c-1.6-0.9-3.4-1.4-5.5-1.4c-1.9,0-3.6,0.5-5.2,1.4 c-1.5,0.9-2.7,2.2-3.6,3.8c-0.9,1.7-1.3,3.6-1.3,5.7c0,2.1,0.4,4,1.3,5.7c0.9,1.6,2,2.9,3.6,3.9C20.7,47.6,22.4,48.1,24.4,48.1z"
            fill="#1f1f1f"
          />
        </g>
        <circle cx="17.6" cy="6.4" r="1.5" fill="#54b226" />
      </svg>
    )
  }
  if (brand === 'Zepto') {
    // Their violet tile with the white mark, drawn as a stroked "z" so it stays
    // crisp at 28px in a folder row.
    return (
      <svg viewBox="0 0 24 24" width={box} height={box} aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#6b21a8" />
        <path
          d="M7.2 6.9h9.6l-6.2 6.4h6.2v3.1H7.2l6.2-6.4H7.2z"
          fill="#ffffff"
        />
      </svg>
    )
  }
  return null
}

const localIcons: Record<string, string> = {
  Amazon:'amazon', BookMyShow:'bms', Myntra:'myntra', Nykaa:'nykaa', Zepto:'zepto', Zomato:'zomato', Croma:'croma', MakeMyTrip:'mmt',
  Flipkart: 'fk', Blinkit: 'blinkit', Swiggy: 'swiggy', 'Google Play': 'play',
}

/**
 * The company's own mark when we have it, otherwise a colour-coded monogram.
 * Always decorative: the brand name is written next to it.
 */
export function BrandLogo({ brand, size = 44, className }: Props) {
  const entry = findBrand(brand)
  const mark = entry ? BRAND_MARKS[entry.name] : undefined
  const color = entry?.color ?? brandColor(brand)
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.28) }

  const icon = entry && localIcons[entry.name]
  if (icon) return <img aria-hidden="true" alt="" className={`brand-mark ${className ?? ''}`}
    src={import.meta.env.BASE_URL + 'brand/' + icon + '.png'} width={size} height={size}
    style={{ ...box, objectFit: 'contain', background: entry?.name === 'Flipkart' ? '#ffe600' : '#fff' }} />

  const handBrands = [
    'Amazon',
    'Myntra',
    'Nykaa',
    'Flipkart',
    'Blinkit',
    'Croma',
    'MakeMyTrip',
    'Zepto',
  ]
  if (entry && handBrands.includes(entry.name)) {
    return (
      <span
        className={`brand-mark brand-mark--logo ${className ?? ''}`}
        style={box}
        aria-hidden="true"
      >
        <HandMark brand={entry.name} size={size} />
      </span>
    )
  }

  const word = entry ? WORDMARK_BOX[entry.name] : undefined
  if (mark && word) {
    return (
      <span
        className={`brand-mark brand-mark--logo brand-mark--word ${className ?? ''}`}
        style={box}
        aria-hidden="true"
      >
        <svg
          viewBox={`0 ${word.y} ${word.w} ${word.h}`}
          width={size * 0.92}
          height={size * 0.92}
          focusable="false"
        >
          <path d={mark.path} fill={readablePlate(mark.hex)} />
        </svg>
      </span>
    )
  }

  if (mark) {
    return (
      <span
        className={`brand-mark brand-mark--logo ${className ?? ''}`}
        style={box}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" width={size * 0.66} height={size * 0.66} focusable="false">
          <path d={mark.path} fill={readablePlate(mark.hex)} />
        </svg>
      </span>
    )
  }

  return (
    <span
      className={`brand-mark ${className ?? ''}`}
      style={{ ...box, background: readablePlate(color), color: '#fffdf7' }}
      aria-hidden="true"
    >
      <span className="brand-mark__letters" style={{ fontSize: Math.round(size * 0.4) }}>
        {monogram(brand)}
      </span>
    </span>
  )
}
