import test from 'node:test'
import assert from 'node:assert/strict'
import { columnSplit, extractCards } from '../src/lib/extract.ts'
import type { TextLine } from '../src/lib/extract.ts'

/**
 * Reproduction of the side-by-side Magicpin screenshot from the recording:
 * two ₹750 Zomato vouchers, one per column, with different codes and PINs. The
 * second voucher used to disappear because the two "Code" labels were read on
 * separate lines, so the text-only split never fired.
 */

const leftText = ['Zomato', 'Voucher 1 of 2', 'Code: ZMTO111222', 'PIN: 0042', '₹750', 'Valid till 31 Dec 2026']
const rightText = ['Zomato', 'Voucher 2 of 2', 'Code: ZMTO333444', 'PIN: 0075', '₹750', 'Valid till 31 Dec 2026']

function boxes(): TextLine[] {
  const lines: TextLine[] = [{ text: 'Magicpin vouchers', x0: 20, x1: 760, y0: 10, y1: 40 }]
  leftText.forEach((text, row) => {
    lines.push({ text, x0: 40, x1: 360, y0: 60 + row * 40, y1: 90 + row * 40 })
  })
  rightText.forEach((text, row) => {
    lines.push({ text, x0: 420, x1: 740, y0: 60 + row * 40, y1: 90 + row * 40 })
  })
  return lines
}

test('geometry splits a side-by-side page into two columns', () => {
  const split = columnSplit(boxes())
  assert.ok(split, 'two columns detected')
  assert.equal(split.left.length, leftText.length + 1)
  assert.equal(split.right.length, rightText.length + 1)
})

test('both vouchers survive, each with its own code, PIN and amount', () => {
  const page = boxes()
  const text = page.map((line) => line.text).join('\n')
  const cards = extractCards(text, 0.9, page)
  assert.equal(cards.length, 2)
  assert.equal(cards[0].code?.value, 'ZMTO111222')
  assert.equal(cards[1].code?.value, 'ZMTO333444')
  // Leading zeros in a PIN are data, not padding.
  assert.equal(cards[0].pin?.value, '0042')
  assert.equal(cards[1].pin?.value, '0075')
  assert.equal(cards[0].value?.value, '750')
  assert.equal(cards[1].value?.value, '750')
})

test('a repeated frame of the same voucher counts once', () => {
  const page = boxes()
  const text = page.map((line) => line.text).join('\n')
  const once = extractCards(text, 0.9, page)
  const twice = extractCards(`${text}\n${text}`, 0.9, [
    ...page,
    ...page.map((line) => ({ ...line, y0: (line.y0 ?? 0) + 400, y1: (line.y1 ?? 0) + 400 })),
  ])
  assert.equal(once.length, 2)
  assert.equal(twice.length, 2)
})

test('a single-column page is not split in two', () => {
  const page: TextLine[] = [
    { text: 'Zomato', x0: 40, x1: 380, y0: 20, y1: 50 },
    { text: 'Code: ZMTO999888', x0: 40, x1: 380, y0: 60, y1: 90 },
    { text: 'PIN: 0042', x0: 40, x1: 380, y0: 100, y1: 130 },
    { text: '₹750', x0: 40, x1: 380, y0: 140, y1: 170 },
    { text: 'Valid till 31 Dec 2026', x0: 40, x1: 380, y0: 180, y1: 210 },
    { text: 'Txn ID 319635151', x0: 40, x1: 380, y0: 220, y1: 250 },
  ]
  assert.equal(columnSplit(page), null)
  const cards = extractCards(page.map((line) => line.text).join('\n'), 0.9, page)
  assert.equal(cards.length, 1)
  assert.equal(cards[0].code?.value, 'ZMTO999888')
})

test('columns read one after the other still yield two vouchers', () => {
  // Text-only fallback: no boxes, and the labels are on separate lines.
  const text = [...leftText, ...rightText].join('\n')
  const cards = extractCards(text, 0.9)
  assert.equal(cards.length, 2)
  assert.deepEqual(
    cards.map((card) => card.code?.value),
    ['ZMTO111222', 'ZMTO333444'],
  )
})
