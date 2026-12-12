import test from 'node:test'
import assert from 'node:assert/strict'
import { healthNote, vaultHealth } from '../src/lib/health.ts'
import type { GiftCard } from '../src/types.ts'

function inDays(days: number): string {
  const at = new Date()
  at.setDate(at.getDate() + days)
  const month = String(at.getMonth() + 1).padStart(2, '0')
  const day = String(at.getDate()).padStart(2, '0')
  return `${at.getFullYear()}-${month}-${day}`
}

function card(overrides: Partial<GiftCard> & { id: string }): GiftCard {
  return {
    brand: 'Swiggy',
    code: `CODE-${overrides.id}`,
    pin: '',
    value: 500,
    originalValue: 500,
    expiry: inDays(30),
    category: 'Food',
    note: '',
    image: null,
    status: 'active',
    addedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  }
}

test('an empty vault scores full and says there is nothing to watch', () => {
  const health = vaultHealth([])
  assert.equal(health.score, 100)
  assert.equal(health.atRisk, 0)
  assert.equal(health.liveCards, 0)
  assert.equal(health.label, 'Nothing to watch yet')
})

test('cards with room left score full marks', () => {
  const health = vaultHealth([
    card({ id: 'a', expiry: inDays(60), value: 1000 }),
    card({ id: 'b', expiry: inDays(120), value: 250 }),
  ])
  assert.equal(health.score, 100)
  assert.equal(health.atRisk, 0)
  assert.equal(health.label, 'In great shape')
})

test('money expiring inside the week costs points and is reported as at risk', () => {
  const health = vaultHealth([
    card({ id: 'soon', expiry: inDays(3), value: 1000 }),
    card({ id: 'later', expiry: inDays(60), value: 1000 }),
  ])
  assert.equal(health.atRisk, 1000)
  assert.equal(health.atRiskCards, 1)
  assert.equal(health.score, 73)
  assert.equal(health.tone, 'ok')
})

test('cards already past their date are counted as lost, and used cards never are', () => {
  const health = vaultHealth([
    card({ id: 'lapsed', expiry: inDays(-4), value: 500 }),
    card({ id: 'fine', expiry: inDays(90), value: 500 }),
    card({ id: 'old', status: 'used', expiry: inDays(-30), value: 900 }),
  ])
  assert.equal(health.lost, 500)
  assert.equal(health.lostCards, 1)
  assert.equal(health.liveBalance, 1000)
  assert.equal(health.score, 90)
})

test('a live card with no date costs a little, not the whole week rule', () => {
  const health = vaultHealth([card({ id: 'undated', expiry: '', value: 400 })])
  assert.equal(health.undated, 1)
  assert.equal(health.atRisk, 0)
  assert.equal(health.score, 95)
})

test('a vault full of lapsing and lapsed cards scores badly but stays in range', () => {
  const expired = Array.from({ length: 10 }, (_, index) =>
    card({ id: `gone-${index}`, expiry: inDays(-2), value: 100 }),
  )
  const soon = Array.from({ length: 10 }, (_, index) =>
    card({ id: `soon-${index}`, expiry: inDays(1), value: 100 }),
  )
  const health = vaultHealth([...expired, ...soon])
  assert.equal(health.score, 58)
  assert.equal(health.tone, 'warn')
  assert.equal(health.atRisk, 1000)
  assert.equal(health.lost, 1000)
  assert.ok(health.score >= 0 && health.score <= 100)
})

test('the note under the dial names the number of cards that lapse', () => {
  assert.equal(
    healthNote(vaultHealth([card({ id: 'a', expiry: inDays(2), value: 300 })])),
    'Money on 1 card lapses within a week',
  )
  assert.equal(
    healthNote(
      vaultHealth([
        card({ id: 'a', expiry: inDays(2), value: 300 }),
        card({ id: 'b', expiry: inDays(5), value: 300 }),
      ]),
    ),
    'Money on 2 cards lapses within a week',
  )
  assert.equal(healthNote(vaultHealth([])), 'No live balances yet. Scan a card and the score starts moving.')
})
