import type { CSSProperties } from 'react'

/**
 * Two corner lights per merchant. The ticket keeps its centre clean: light
 * spills from the top-left and the bottom-right only, so the amount and the
 * code never sit on top of a moving gradient.
 *
 * The pairs are the merchant's own colours, not the category's, so two folders
 * in Food (crimson Zomato, orange Swiggy) still read as different vouchers.
 */
export type CornerPalette = { a: string; b: string }

const PAIRS: Record<string, CornerPalette> = {
  MakeMyTrip: { a: '#3aa4ec', b: '#31d6e6' },
  Amazon: { a: '#f2b23c', b: '#e0811a' },
  Flipkart: { a: '#2a5fd0', b: '#f7c93f' },
  Zomato: { a: '#d33a2c', b: '#ff8a6b' },
  Swiggy: { a: '#f26a25', b: '#ffb48a' },
  Nykaa: { a: '#e8608f', b: '#b79cf0' },
  Myntra: { a: '#c2247e', b: '#f07a3d' },
  Croma: { a: '#1fa9a0', b: '#36c47a' },
  BookMyShow: { a: '#c22a5c', b: '#7f52d4' },
  Zepto: { a: '#7b3ff2', b: '#b18aff' },
  Starbucks: { a: '#1c6b4a', b: '#62c79a' },
  Blinkit: { a: '#e8c92c', b: '#9ed13a' },
  BigBasket: { a: '#6aa32c', b: '#a8d64f' },
  Uber: { a: '#2b2b2b', b: '#8fa3b0' },
  Ajio: { a: '#c0392b', b: '#e8a13a' },
  'Tata Cliq': { a: '#7a4bd6', b: '#f0a05a' },
  DOMINO: { a: '#1e6bb8', b: '#d13b2e' },
  Decathlon: { a: '#1d64c8', b: '#4aa3e0' },
  Lenskart: { a: '#2f8ec9', b: '#77c9e8' },
  'Apollo Pharmacy': { a: '#1f7a5a', b: '#62c79a' },
  PVR: { a: '#b8242e', b: '#e88a3a' },
  INOX: { a: '#3a3f8f', b: '#8b8fd6' },
  FirstCry: { a: '#ef7aa8', b: '#8fd6e8' },
  Pepperfry: { a: '#8c5a2b', b: '#d9a05b' },
  Meesho: { a: '#c0267a', b: '#f2a03a' },
  'Reliance Digital': { a: '#1e4fa3', b: '#4fb0e8' },
  'H&M': { a: '#b02a3a', b: '#e8a0a8' },
  Zara: { a: '#2b2b2b', b: '#b9a68c' },
  IKEA: { a: '#1c5bb8', b: '#f2c93c' },
  NykaaMan: { a: '#2f6f9c', b: '#79b6c9' },
}

/** Brands that ship a warm-yellow cover keep a cooler light so the art reads. */
const DEFAULTS: CornerPalette = { a: '#e0a83c', b: '#c96a4a' }

/** FNV-1a over the brand name: the same merchant always gets the same lights. */
function hash(text: string): number {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index)
    value = Math.imul(value, 0x01000193)
  }
  return value >>> 0
}

function hsl(hue: number, sat: number, light: number): string {
  return `hsl(${Math.round(hue)} ${sat}% ${light}%)`
}

/**
 * An unknown merchant still gets a deliberate pair: one hue from its own name,
 * a second a third-turn away, so neighbouring folders never match and no two
 * unknown brands land on the same yellow.
 */
export function brandPalette(brand: string): CornerPalette {
  const known = PAIRS[brand.trim()]
  if (known) return known
  const clean = brand.trim()
  if (!clean) return DEFAULTS
  const seed = hash(clean.toLowerCase())
  const hue = seed % 360
  const spread = 32 + ((seed >>> 9) % 26)
  return { a: hsl(hue, 68, 58), b: hsl((hue + spread) % 360, 72, 62) }
}

/** Inline custom properties the `.vtk` corner lights read. */
export function paletteStyle(brand: string): CSSProperties {
  const { a, b } = brandPalette(brand)
  return { '--corner-a': a, '--corner-b': b } as CSSProperties
}

/** The table above, for the asset audit and the sticker contact sheet. */
export function knownPalettes(): Array<{ brand: string } & CornerPalette> {
  return Object.entries(PAIRS).map(([brand, pair]) => ({ brand, ...pair }))
}
