import type { Currency, Settings } from '../types.ts'
import { DEFAULT_SETTINGS, readSettings, writeSettings } from './db.ts'

export type { Settings }

export const CURRENCIES: { code: Currency; label: string }[] = [
  { code: 'INR', label: 'Indian rupee' },
  { code: 'USD', label: 'US dollar' },
  { code: 'EUR', label: 'Euro' },
  { code: 'GBP', label: 'Pound sterling' },
  { code: 'AED', label: 'UAE dirham' },
]

export { DEFAULT_SETTINGS, readSettings, writeSettings }

export function applyTheme(theme: Settings['theme']): void {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#14100d' : '#FFF6E7')
}

/** Accent and motion are set on the root element so every surface follows. */
export function applyFeel(accent: Settings['accent'], reduceMotion: boolean): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.accent = accent ?? 'brick'
  if (reduceMotion) root.dataset.motion = 'reduced'
  else delete root.dataset.motion
}
