import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MascotController,
  expireMascot,
  reduceMascot,
  viewOf,
  walletBase,
  weekMood,
} from '../src/lib/mascotState.ts'
import type { GiftCard } from '../src/types.ts'

const now = Date.UTC(2026, 5, 12, 10, 0, 0)
const today = new Date(2026, 5, 12)

const base = () => ({ base: walletBase([], today), active: null, seq: 0 })

const card = (patch: Partial<GiftCard>): GiftCard =>
  ({
    id: 'c1',
    brand: 'Nykaa',
    category: 'Beauty',
    code: 'NYKA 7H2M 4QRP',
    value: 75000,
    expiry: '2026-06-20',
    status: 'active',
    addedAt: '2026-06-01',
    ...patch,
  }) as GiftCard

test('errors outrank live work and live work outranks idle', () => {
  let state = reduceMascot(base(), { type: 'file-picked' }, now)
  state = reduceMascot(state, { type: 'scan-start' }, now + 10)
  state = reduceMascot(state, { type: 'failed' }, now + 20)
  assert.equal(viewOf(state).expression, 'failed')
  const stale = reduceMascot(state, { type: 'scan-start' }, now + 30)
  assert.equal(viewOf(stale).expression, 'failed', 'a running scan cannot hide an error')
  const duplicate = reduceMascot(state, { type: 'duplicate' }, now + 40)
  assert.equal(viewOf(duplicate).expression, 'failed', 'a lower error never hides a failed save')
  const again = reduceMascot(state, { type: 'failed' }, now + 60)
  assert.equal(viewOf(again).expression, 'failed', 'equal priority refreshes the same face')
})

test('a detected count reaches the face and multiple vouchers look excited', () => {
  let state = reduceMascot(base(), { type: 'detected', count: 2 }, now)
  assert.equal(viewOf(state).expression, 'excited')
  assert.equal(viewOf(state).count, 2)
  assert.match(viewOf(state).label, /2 vouchers/)
  state = reduceMascot(base(), { type: 'detected', count: 1 }, now)
  assert.equal(viewOf(state).expression, 'excited', 'one voucher found is not one voucher saved')
  assert.equal(viewOf(state).count, 1)
  assert.match(viewOf(state).label, /1 voucher/)
})

test('an old hold cannot clear a newer event', () => {
  let state = reduceMascot(base(), { type: 'saved' }, now)
  const oldSeq = state.active?.seq ?? 0
  state = reduceMascot(state, { type: 'failed' }, now + 50)
  const afterOld = expireMascot(state, oldSeq, now + 5000)
  assert.equal(viewOf(afterOld).expression, 'failed', 'the stale timer is ignored')
  const ownSeq = state.active?.seq ?? 0
  const afterOwn = expireMascot(state, ownSeq, now + 6000)
  assert.equal(viewOf(afterOwn).expression, 'empty', 'its own hold expires back to the wallet')
})

test('a hold expires back to the wallet mood, not to a random face', () => {
  const start = { ...base(), base: walletBase([card({ expiry: '2026-06-12' })], today) }
  const saved = reduceMascot(start, { type: 'saved' }, now)
  assert.equal(viewOf(saved).expression, 'saved')
  const expired = expireMascot(saved, saved.active?.seq ?? 0, now + 3000)
  assert.equal(viewOf(expired).expression, 'expiring')
})

test('the wallet base follows real cards: empty, expiring, spent, quiet', () => {
  assert.equal(walletBase([], today).expression, 'empty')
  assert.equal(walletBase([card({ expiry: '2026-06-12' })], today).expression, 'expiring')
  assert.equal(walletBase([card({ expiry: '2026-06-14' })], today).expression, 'expiring')
  assert.equal(walletBase([card({ expiry: '2026-08-01' })], today).expression, 'idle')
  assert.equal(
    walletBase([card({ status: 'used', value: 0, expiry: '2026-07-01' })], today).expression,
    'celebrate',
  )
  assert.equal(
    walletBase([card({ status: 'archived', value: 0, expiry: '2026-07-01' })], today).expression,
    'empty',
  )
})

test('the week widget picks its face from the same expiry data', () => {
  assert.equal(weekMood([card({ expiry: '2026-06-12' })], today), 'expiring')
  assert.equal(weekMood([card({ expiry: '2026-06-15' })], today), 'curious')
  assert.equal(weekMood([card({ expiry: '2026-09-01' })], today), 'idle')
  assert.equal(weekMood([], today), 'empty')
})

test('the controller notifies subscribers and hands out its mood', () => {
  const controller = new MascotController()
  let calls = 0
  const stop = controller.subscribe(() => {
    calls += 1
  })
  controller.emit({ type: 'scan-start' }, now)
  assert.equal(controller.getSnapshot().expression, 'scanning')
  assert.ok(calls >= 1)
  stop()
  controller.emit({ type: 'failed' }, now + 1)
  assert.equal(calls, 1, 'unsubscribed listeners are not called')
})
