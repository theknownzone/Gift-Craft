import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SHELF_HOME, closesFolder, shelfDepth, shelfNav } from '../src/lib/shelfNav.ts'
import type { ShelfNav } from '../src/lib/shelfNav.ts'

type BandKey = ShelfNav['band']

function band(state: ShelfNav, key: BandKey): ShelfNav {
  return shelfNav(state, { type: 'band', key })
}

test('Shelf → Beauty → Nykaa → reveal → Travel closes Nykaa in one tap', () => {
  let nav = band(SHELF_HOME, 'Beauty')
  assert.deepEqual(nav, { band: 'Beauty', folder: null })

  nav = shelfNav(nav, { type: 'folder', key: 'nykaa' })
  assert.deepEqual(nav, { band: 'Beauty', folder: 'nykaa' })
  // The zipper lives inside the open folder's tickets, so a non-null folder is
  // the state in which a revealed code can exist.
  assert.equal(shelfDepth(nav), 2)

  const afterTravel = band(nav, 'Travel')
  assert.deepEqual(afterTravel, { band: 'Travel', folder: null })
  // folder === null unmounts the Nykaa tickets: reopening them starts masked.
  assert.equal(afterTravel.folder, null)
})

test('Travel → Food → Everything keeps one band at a time', () => {
  const nav = band(band(band(SHELF_HOME, 'Travel'), 'Food'), 'all')
  assert.deepEqual(nav, { band: 'all', folder: null })
})

test('rapid taps land on the last chip, with no folder left open', () => {
  const taps: BandKey[] = ['Beauty', 'Travel', 'Food', 'Beauty', 'Travel']
  const nav = taps.reduce<ShelfNav>((state, key) => band(state, key), SHELF_HOME)
  assert.deepEqual(nav, { band: 'Travel', folder: null })
})

test('tapping the active chip selects it instead of toggling to Everything', () => {
  const nav = band(band(SHELF_HOME, 'Beauty'), 'Beauty')
  assert.deepEqual(nav, { band: 'Beauty', folder: null })
  assert.equal(closesFolder({ band: 'Beauty', folder: 'nykaa' }, 'Beauty'), true)
  assert.equal(closesFolder({ band: 'Beauty', folder: null }, 'Beauty'), false)
})

test('Back closes the folder, then the band, then leaves the shelf', () => {
  let nav = shelfNav(band(SHELF_HOME, 'Beauty'), { type: 'folder', key: 'nykaa' })
  nav = shelfNav(nav, { type: 'back' })
  assert.deepEqual(nav, { band: 'Beauty', folder: null })
  nav = shelfNav(nav, { type: 'back' })
  assert.deepEqual(nav, SHELF_HOME)
  nav = shelfNav(nav, { type: 'back' })
  assert.deepEqual(nav, SHELF_HOME, 'at the top the app handles Back itself')
})

test('opening a folder keeps the band; flat keeps the band and drops the folder', () => {
  const nav = shelfNav(band(SHELF_HOME, 'Beauty'), { type: 'folder', key: 'nykaa' })
  assert.equal(nav.band, 'Beauty')
  assert.deepEqual(shelfNav(nav, { type: 'flat' }), { band: 'Beauty', folder: null })
  assert.deepEqual(shelfNav(nav, { type: 'closeFolder' }), { band: 'Beauty', folder: null })
  assert.deepEqual(shelfNav(nav, { type: 'closeBand' }), SHELF_HOME)
})

test('depth drives the history entries the shelf owns', () => {
  assert.equal(shelfDepth(SHELF_HOME), 0)
  assert.equal(shelfDepth({ band: 'Beauty', folder: null }), 1)
  assert.equal(shelfDepth({ band: 'Beauty', folder: 'nykaa' }), 2)
})
