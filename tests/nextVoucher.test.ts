import test from 'node:test'
import assert from 'node:assert/strict'
import { nextVoucher, usableNow } from '../src/lib/nextVoucher.ts'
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
    brand: 'Zomato',
    code: `CODE-${overrides.id}`,
    pin: '0042',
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

test('the next voucher is the same merchant, nearest expiry first', () => {
  const used = card({ id: 'a', expiry: inDays(2) })
  const cards = [
    used,
    card({ id: 'b', expiry: inDays(12) }),
    card({ id: 'c', expiry: inDays(4) }),
    card({ id: 'd', brand: 'Swiggy', expiry: inDays(1) }),
  ]
  const { next, allUsed } = nextVoucher(cards, used)
  assert.equal(next?.id, 'c')
  assert.equal(allUsed, false)
})

test('expired, archived, used and zero-balance vouchers are never offered', () => {
  const used = card({ id: 'a' })
  const cards = [
    used,
    card({ id: 'expired', expiry: inDays(-1) }),
    card({ id: 'archived', status: 'archived' }),
    card({ id: 'spent', status: 'used' }),
    card({ id: 'empty', value: 0 }),
  ]
  const { next } = nextVoucher(cards, used)
  assert.equal(next, null)
})

test('all used is claimed only when every voucher of the merchant is used', () => {
  const used = card({ id: 'a' })
  const siblings = [used, card({ id: 'b', status: 'used' })]
  assert.equal(nextVoucher(siblings, used).allUsed, true)

  const mixed = [used, card({ id: 'b', expiry: inDays(-3) })]
  assert.equal(nextVoucher(mixed, used).allUsed, false)
})

test('a voucher with no expiry still counts as usable and sorts last', () => {
  const used = card({ id: 'a' })
  const cards = [used, card({ id: 'open', expiry: '' }), card({ id: 'soon', expiry: inDays(3) })]
  assert.equal(nextVoucher(cards, used).next?.id, 'soon')
  assert.equal(usableNow(card({ id: 'open', expiry: '' })), true)
})

test('the merchant is matched with stray spacing and case', () => {
  const used = card({ id: 'a', brand: 'zomato' })
  const cards = [used, card({ id: 'b', brand: '  Zomato ' })]
  assert.equal(nextVoucher(cards, used).next?.id, 'b')
})
