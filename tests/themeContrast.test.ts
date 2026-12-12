import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

/**
 * Every combination of theme and accent must keep its own copy readable.
 * The CSS is the single source of truth here: this parses the `:root` token
 * blocks exactly as the browser cascades them, then measures the pairs the
 * screens actually paint together. It exists because the Forest accent once
 * shipped `--accent-soft: #e3eddd` into dark mode and the rescue panel drew
 * cream text on it at 1.24:1.
 */

type Tokens = Record<string, string>

const CSS = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
)

function rootBlocks(): { selector: string; tokens: Tokens }[] {
  const blocks: { selector: string; tokens: Tokens }[] = []
  const re = /([^{}]+)\{([^{}]*)\}/g
  let m: RegExpExecArray | null
  while ((m = re.exec(CSS))) {
    const selector = m[1].trim()
    if (!/^:root(\[[^\]]*\])*$/.test(selector) && !selector.split(',').every((s) => /^:root(\[[^\]]*\])*$/.test(s.trim()))) continue
    const tokens: Tokens = {}
    for (const decl of m[2].split(';')) {
      const i = decl.indexOf(':')
      if (i < 0) continue
      const name = decl.slice(0, i).trim()
      const value = decl.slice(i + 1).trim()
      if (name.startsWith('--')) tokens[name] = value
    }
    blocks.push({ selector, tokens })
  }
  return blocks
}

const BLOCKS = rootBlocks()

function applies(selector: string, theme: 'light' | 'dark', accent: string): boolean {
  return selector.split(',').some((part) => {
    const s = part.trim()
    if (!s.startsWith(':root')) return false
    const themeAttr = s.match(/\[data-theme=["']?(light|dark)["']?\]/)
    const accentAttr = s.match(/\[data-accent=["']?([a-z]+)["']?\]/)
    if (themeAttr && themeAttr[1] !== theme) return false
    if (accentAttr && accentAttr[1] !== accent) return false
    return true
  })
}

function tokensFor(theme: 'light' | 'dark', accent: string): Tokens {
  const out: Tokens = {}
  for (const block of BLOCKS) {
    if (!applies(block.selector, theme, accent)) continue
    Object.assign(out, block.tokens)
  }
  return out
}

function resolve(tokens: Tokens, value: string): string {
  let v = value.trim()
  for (let i = 0; i < 4 && v.startsWith('var('); i++) {
    const name = v.slice(4, v.indexOf(')')).split(',')[0].trim()
    v = (tokens[name] ?? '').trim()
  }
  return v
}

function rgb(hex: string): [number, number, number] | null {
  const h = hex.replace('#', '').trim()
  if (!/^[0-9a-f]{3}$|^[0-9a-f]{6}$/i.test(h)) return null
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number]
}

function luminance([r, g, b]: [number, number, number]): number {
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrast(a: string, b: string): number {
  const ca = rgb(a)
  const cb = rgb(b)
  assert.ok(ca, `unreadable colour ${a}`)
  assert.ok(cb, `unreadable colour ${b}`)
  const la = luminance(ca)
  const lb = luminance(cb)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

const THEMES = ['light', 'dark'] as const
const ACCENTS = ['brick', 'teal', 'violet', 'forest']

/** Surfaces a foreground is actually drawn on. */
const PAPER_SURFACES = ['--paper', '--paper-2', '--card', '--field', '--accent-soft']

test('text tokens clear 4.5:1 on every surface, in every theme and accent', () => {
  const failures: string[] = []
  for (const theme of THEMES) {
    for (const accent of ACCENTS) {
      const t = tokensFor(theme, accent)
      for (const [fg, surfaces] of [
        ['--ink', PAPER_SURFACES],
        ['--ink-soft', PAPER_SURFACES],
        ['--ink-ghost', ['--paper', '--card', '--field']],
        ['--accent', ['--paper', '--paper-2', '--card', '--field']],
        ['--accent-ink', ['--paper', '--card', '--accent-soft']],
      ] as [string, string[]][]) {
        const fgValue = resolve(t, `var(${fg})`)
        for (const surface of surfaces) {
          const bgValue = resolve(t, `var(${surface})`)
          const ratio = contrast(fgValue, bgValue)
          if (ratio < 4.5) {
            failures.push(
              `${theme}/${accent}: ${fg} ${fgValue} on ${surface} ${bgValue} = ${ratio.toFixed(2)}:1`,
            )
          }
        }
      }
    }
  }
  assert.deepEqual(failures, [])
})

test('accent fills keep their own ink readable', () => {
  const failures: string[] = []
  for (const theme of THEMES) {
    for (const accent of ACCENTS) {
      const t = tokensFor(theme, accent)
      const ink = resolve(t, 'var(--on-accent)')
      for (const fill of ['--accent', '--pink']) {
        const bg = resolve(t, `var(${fill})`)
        const ratio = contrast(ink, bg)
        if (ratio < 4.5) failures.push(`${theme}/${accent}: ${ink} on ${fill} ${bg} = ${ratio.toFixed(2)}:1`)
      }
      // Ink text on the accent wash (stat cards, warn drawers, ghost chips).
      const ratio = contrast(resolve(t, 'var(--ink)'), resolve(t, 'var(--accent-soft)'))
      if (ratio < 4.5) failures.push(`${theme}/${accent}: ink on accent-soft = ${ratio.toFixed(2)}:1`)
    }
  }
  assert.deepEqual(failures, [])
})
