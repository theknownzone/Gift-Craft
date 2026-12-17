import test from 'node:test'
import assert from 'node:assert/strict'
import { positionedRows } from '../src/lib/ocrColumns.ts'
import { extractCards } from '../src/lib/extract.ts'

const word = (text: string, x0: number, y0: number) => ({
  text, bbox: { x0, x1: x0 + text.length * 10, y0, y1: y0 + 20 },
})

test('merged BookMyShow rows preserve two equal amounts and distinct PINs', () => {
  const rows = [
    ['BookMyShow','BookMyShow'],
    ['Gift Voucher worth Rs. 750','Gift Voucher worth Rs. 750'],
    ['Code','Code'], ['SHOW357842','PLAY784526'],
    ['Pin','Pin'], ['0067892345678901','0012345678901234'],
  ].map((row,i) => row.map((text,j) => word(text,20+j*500,i*42)))
  const lines = positionedRows(rows)
  const cards = extractCards(lines.map(line => line.text).join('\n'), .95, lines)
  assert.deepEqual(cards.map(c => [c.code?.value,c.pin?.value,c.value?.value]), [
    ['SHOW357842','0067892345678901','750'],
    ['PLAY784526','0012345678901234','750'],
  ])
})
test('one code with a wide gap remains a single field', () => {
  assert.equal(positionedRows([[word('Code',10,0),word('SHOW357842',520,0)]])[0].text,'Code SHOW357842')
})
