import test from 'node:test'
import assert from 'node:assert/strict'
import { money, newCard, normalizeCard } from '../src/lib/cards.ts'
import { claimFull, logSpend, spentTotal, undoSpend } from '../src/lib/spend.ts'
import { totals } from '../src/lib/insights.ts'
import { parseAmount, toPaise } from '../src/lib/money.ts'
import { draftToCard, parseVoucherText } from '../src/lib/voucherImport.ts'

/**
 * The reported bug in one line: the review field read 750 and the wallet showed
 * ₹75,000, because the reviewed value was already paise and the store converted
 * it a second time. These assertions follow one value from text to Insights.
 */

const zomato = (code: string, paise = 75_000) =>
  newCard({
    brand: 'Zomato',
    code,
    value: paise,
    expiry: '2026-12-31',
    category: 'Food',
  })

test('a reviewed 750 saves as ₹750, not ₹75,000', () => {
  const card = zomato('ZMTO750AAA')
  assert.equal(card.value, 75_000)
  assert.equal(card.originalValue, 75_000)
  assert.equal(card.moneyUnit, 'paise')
  assert.equal(money(card.value), '₹750')
})

test('broadcasting a fresh card through the store changes nothing', () => {
  const card = zomato('ZMTO750BBB')
  const stored = normalizeCard(JSON.parse(JSON.stringify(card)))
  assert.equal(stored.value, 75_000)
  assert.equal(money(stored.value), '₹750')
})

test('two ₹750 Zomato vouchers total ₹1,500 and stay distinct', () => {
  const cards = [zomato('ZMTO750CCC'), zomato('ZMTO750DDD')]
  assert.equal(new Set(cards.map((card) => card.code)).size, 2)
  assert.equal(totals(cards).outstanding, 150_000)
  assert.equal(money(totals(cards).outstanding), '₹1,500')
})

test('₹125.50 spend leaves ₹624.50 on the card and ₹1,374.50 usable', () => {
  const [first, second] = [zomato('ZMTO750EEE'), zomato('ZMTO750FFF')]
  const spent = logSpend(first, parseAmount('125.50') ?? 0, new Date('2026-12-11T10:00:00Z'))
  assert.equal(spent.value, 62_450)
  assert.equal(money(spent.value), '₹624.50')
  assert.equal(money(totals([spent, second]).outstanding), '₹1,374.50')
  assert.equal(spent.status, 'active')
})

test('claiming the rest records ₹624.50 once and leaves the other ₹750 alone', () => {
  const [first, second] = [zomato('ZMTO750GGG'), zomato('ZMTO750HHH')]
  const afterSpend = logSpend(first, parseAmount('125.50') ?? 0, new Date('2026-12-11T10:00:00Z'))
  const claimed = claimFull(afterSpend, new Date('2026-12-11T11:00:00Z'))
  assert.equal(claimed.value, 0)
  assert.equal(claimed.status, 'used')
  assert.equal(money(claimed.spends[0].amount), '₹624.50')
  assert.equal(money(spentTotal([claimed])), '₹750')
  assert.equal(money(second.value), '₹750')
  assert.equal(money(totals([claimed, second]).outstanding), '₹750')

  // A double tap: the card is already closed, so nothing is recorded twice.
  const again = claimFull(claimed, new Date('2026-12-11T11:00:01Z'))
  assert.equal(again.spends.length, claimed.spends.length)
  assert.equal(totals([again, second]).outstanding, 75_000)
})

test('undo and a reload restore the money exactly', () => {
  const [first, second] = [zomato('ZMTO750JJJ'), zomato('ZMTO750KKK')]
  const spent = logSpend(first, toPaise(125.5), new Date('2026-12-11T10:00:00Z'))
  const reloaded = [spent, second].map((card) => normalizeCard(JSON.parse(JSON.stringify(card))))
  assert.equal(money(totals(reloaded).outstanding), '₹1,374.50')

  const undone = undoSpend(reloaded[0], reloaded[0].spends[0].id)
  assert.equal(undone.value, 75_000)
  assert.equal(money(totals([undone, reloaded[1]]).outstanding), '₹1,500')
  assert.equal(undone.spends.length, 0)
})

test('whole, decimal, zero and blank amounts each convert once', () => {
  const cases: [string, number][] = [
    ['0', 0],
    ['25.50', 2_550],
    ['1,250.75', 125_075],
    ['750', 75_000],
  ]
  for (const [typed, paise] of cases) {
    const parsed = parseAmount(typed) ?? 0
    assert.equal(parsed, paise, `${typed} → paise`)
    const card = newCard({
      brand: 'Zomato',
      code: `ZMTO-${typed.replace(/\W/g, '')}`,
      value: parsed,
      expiry: '2026-12-31',
      category: 'Food',
    })
    assert.equal(card.value, paise, `${typed} stored once`)
    assert.equal(money(card.value), money(paise))
  }
  const blank = newCard({
    brand: 'Zomato',
    code: 'ZMTOBLANK',
    value: parseAmount('') ?? Number.NaN,
    expiry: '2026-12-31',
    category: 'Food',
  })
  assert.equal(blank.value, 0)
})

test('a pasted Magicpin list of two same-amount vouchers keeps both', () => {
  const text = [
    'Magicpin voucher',
    'Zomato',
    'Code: ZMTO111222',
    'PIN: 0042',
    'Balance: ₹750',
    'Expiry: 2026-12-31',
    '',
    'Zomato',
    'Code: ZMTO333444',
    'PIN: 0075',
    'Balance: ₹750',
    'Expiry: 2026-12-31',
  ].join('\n')
  const batch = parseVoucherText(text)
  assert.equal(batch.rows.length, 2)
  const cards = batch.rows.map((row) => draftToCard(row, 'batch-1'))
  assert.equal(cards.length, 2)
  assert.equal(cards[0].pin, '0042')
  assert.equal(cards[1].pin, '0075')
  assert.equal(money(totals(cards).outstanding), '₹1,500')
  for (const card of cards) {
    assert.equal(card.value, 75_000)
    assert.equal(card.spends.length, 0)
  }
})

test('insights read the same paise the cards hold', () => {
  const cards = [zomato('ZMTO750LLL'), zomato('ZMTO750MMM')]
  const spent = logSpend(cards[0], 12_550, new Date('2026-12-11T10:00:00Z'))
  const sum = totals([spent, cards[1]])
  assert.equal(money(sum.received), '₹1,500')
  assert.equal(money(sum.outstanding), '₹1,374.50')
  assert.equal(money(sum.used), '₹125.50')
})
