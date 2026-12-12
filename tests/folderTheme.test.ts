import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

/**
 * The dark theme once painted merchant folder captions in the outline colour
 * (#0b0908 — the rgb(11,9,8) from the report) on the navy card surface, about
 * 1.1:1. These checks read the shipped stylesheet so a later token tidy cannot
 * quietly put the outline and the caption back on one colour.
 */
const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')

function blockAfter(start: RegExp): string {
  const at = css.search(start)
  assert.notEqual(at, -1, `missing ${start}`)
  const open = css.indexOf('{', at)
  let depth = 0
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1
    else if (css[i] === '}') {
      depth -= 1
      if (depth === 0) return css.slice(open + 1, i)
    }
  }
  throw new Error(`unclosed block ${start}`)
}

function token(block: string, name: string): string {
  const match = block.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`))
  assert.ok(match, `missing ${name}`)
  return match[1]
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

function blend(fg: string, bg: string, alpha: number): string {
  const pair = (at: number) =>
    Math.round(
      parseInt(fg.slice(at, at + 2), 16) * alpha + parseInt(bg.slice(at, at + 2), 16) * (1 - alpha),
    )
      .toString(16)
      .padStart(2, '0')
  return `#${pair(1)}${pair(3)}${pair(5)}`
}

const lightRoot = blockAfter(/^:root \{/m)
const darkRoot = blockAfter(/:root\[data-theme=["']dark["']\] \{[^}]*--card:/)
const lightFolder = blockAfter(/\.folder \{[^}]*--folder-ink/)
const darkFolder = blockAfter(/:root\[data-theme=["']dark["']\] \.folder \{/)

test('folder captions use their own text token, not the outline', () => {
  for (const block of [lightFolder, darkFolder]) {
    assert.ok(block.includes('--folder-text:'), 'folder block must define --folder-text')
    assert.ok(block.includes('--folder-text-soft:'), 'folder block must define --folder-text-soft')
  }
  const body = blockAfter(/\.folder__body \{/)
  assert.match(body, /color: var\(--folder-text\)/)
  assert.doesNotMatch(body, /color: var\(--folder-ink\)/)
})

test('dark folder captions clear 4.5:1 on the dark sheet', () => {
  const sheet = token(darkRoot, '--card')
  const name = token(darkFolder, '--folder-text')

  /* Both tokens also have to be readable, not just the primary one: the meta
     line under the balance is 12px and sits at 0.9 opacity. */
  const soft = blend(token(darkFolder, '--folder-text-soft'), sheet, 0.9)

  assert.ok(contrast(name, sheet) >= 4.5, `name ${name} on ${sheet} is ${contrast(name, sheet).toFixed(2)}:1`)
  assert.ok(contrast(soft, sheet) >= 4.5, `soft ${soft} on ${sheet} is ${contrast(soft, sheet).toFixed(2)}:1`)
  assert.notEqual(name, '#0b0908')
})

test('light folder captions clear 4.5:1 on the light sheet', () => {
  const sheet = token(lightRoot, '--card')
  const name = token(lightFolder, '--folder-text')
  const soft = blend(token(lightFolder, '--folder-text-soft'), sheet, 0.92)
  assert.ok(contrast(name, sheet) >= 4.5)
  assert.ok(contrast(soft, sheet) >= 4.5, `soft ${soft} on ${sheet} is ${contrast(soft, sheet).toFixed(2)}:1`)
})
