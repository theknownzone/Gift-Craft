import type { GiftCard, Settings } from '../types'
import { STORAGE_KEY, normalizeCard } from './cards.ts'

/**
 * The vault lives in IndexedDB (`card-crate` / `cards`) since v2, keyed by id.
 * An older vault saved under `card-crate.cards.v1` in localStorage is migrated
 * on first read and left in place as a backup — nothing is destroyed.
 */
const DB_NAME = 'card-crate'
const DB_VERSION = 1
const CARDS = 'cards'
const META = 'meta'
const SEALED = 'sealed'
const MIGRATED = 'card-crate.migrated.v2'
export const SETTINGS_KEY = 'card-crate.settings.v1'

let dbPromise: Promise<IDBDatabase> | null = null

function hasIdb(): boolean {
  return typeof indexedDB !== 'undefined'
}

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(CARDS)) db.createObjectStore(CARDS, { keyPath: 'id' })
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META)
      if (!db.objectStoreNames.contains(SEALED)) db.createObjectStore(SEALED)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB refused to open'))
    request.onblocked = () => reject(new Error('IndexedDB is blocked by another tab'))
  })
  return dbPromise
}

function wrap<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })
}

async function readAll(): Promise<GiftCard[]> {
  const db = await openDb()
  const rows = await wrap(db.transaction(CARDS, 'readonly').objectStore(CARDS).getAll())
  return (rows as GiftCard[]).map(normalizeCard)
}

function legacyCards(): GiftCard[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    return parsed
      .filter((item) => item && typeof (item as GiftCard).brand === 'string')
      .map((item) => normalizeCard(item as GiftCard))
  } catch {
    return null
  }
}

async function writeAll(cards: GiftCard[]): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(CARDS, 'readwrite')
  const store = tx.objectStore(CARDS)
  const keep = new Set(cards.map((card) => card.id))
  const existing = (await wrap(store.getAllKeys())) as string[]
  try {
    for (const key of existing) if (!keep.has(key)) store.delete(key)
    for (const card of cards) store.put(card)
  } catch (error) {
    // Synchronous clone errors must not commit the deletes or a partial batch.
    tx.abort()
    throw error
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Could not save the vault'))
    tx.onabort = () => reject(tx.error ?? new Error('Saving was cancelled'))
  })
}

/**
 * Cards as saved on this device, migrating a v1 localStorage vault once.
 * An empty vault stays empty: demo cards are only loaded when the person asks
 * for them, so a first run never silently doubles the totals.
 */
export async function readCards(): Promise<GiftCard[]> {
  if (!hasIdb()) return legacyCards() ?? []
  // An unreadable database is not an empty vault. Never replace it with a stale copy.
  const stored = await readAll()
  if (localStorage.getItem(MIGRATED)) return stored
  const legacy = legacyCards()
  if (legacy?.length) {
    if (!stored.length) await writeAll(legacy)
    localStorage.setItem(MIGRATED, '1')
    if (!stored.length) return legacy
  }
  return stored
}

export async function writeCards(cards: GiftCard[]): Promise<void> {
  if (!hasIdb()) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards))
    return
  }
  await writeAll(cards)
}

export async function readMeta<T>(key: string): Promise<T | null> {
  if (!hasIdb()) {
    const raw = localStorage.getItem(`card-crate.meta.${key}`)
    return raw ? (JSON.parse(raw) as T) : null
  }
  const db = await openDb()
  const value = await wrap(db.transaction(META, 'readonly').objectStore(META).get(key))
  return (value as T) ?? null
}

export async function writeMeta<T>(key: string, value: T | null): Promise<void> {
  if (!hasIdb()) {
    if (value === null) localStorage.removeItem(`card-crate.meta.${key}`)
    else localStorage.setItem(`card-crate.meta.${key}`, JSON.stringify(value))
    return
  }
  const db = await openDb()
  const tx = db.transaction(META, 'readwrite')
  if (value === null) tx.objectStore(META).delete(key)
  else tx.objectStore(META).put(value, key)
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Could not write vault settings'))
  })
}

/* ----------------------------------------------------------------------------
   Encrypted vault: when an app lock is on, the whole card list is one AES-GCM
   blob. Only the lock config (salt + verifier) stays readable.
---------------------------------------------------------------------------- */

export async function readSealed(): Promise<string | null> {
  if (!hasIdb()) return localStorage.getItem('card-crate.sealed')
  const db = await openDb()
  const value = await wrap(db.transaction(SEALED, 'readonly').objectStore(SEALED).get('vault'))
  return typeof value === 'string' ? value : null
}

export async function writeSealed(blob: string | null): Promise<void> {
  if (!hasIdb()) {
    if (blob === null) localStorage.removeItem('card-crate.sealed')
    else localStorage.setItem('card-crate.sealed', blob)
    return
  }
  const db = await openDb()
  const tx = db.transaction(SEALED, 'readwrite')
  if (blob === null) tx.objectStore(SEALED).delete('vault')
  else tx.objectStore(SEALED).put(blob, 'vault')
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Could not write the sealed vault'))
  })
}

/* ----------------------------------------------------------------------------
   Settings: small, readable preferences.
---------------------------------------------------------------------------- */

export const DEFAULT_SETTINGS: Settings = {
  currency: 'INR',
  language: 'en',
  theme: 'light',
  accent: 'brick',
  reduceMotion: false,
  sounds: true,
  haptics: true,
  reminderDays: [7, 3, 1, 0],
  quietHours: { from: 22, to: 7 },
  notifications: false,
  demoLoaded: false,
  onboarded: false,
  unboxed: false,
}

export function readSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<Settings>
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      quietHours: parsed.quietHours ?? DEFAULT_SETTINGS.quietHours,
      reminderDays: Array.isArray(parsed.reminderDays)
        ? parsed.reminderDays
        : DEFAULT_SETTINGS.reminderDays,
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function writeSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* private mode: preferences still apply for this visit */
  }
}

/** Removes every stored copy of the vault, including the legacy one. */
export async function clearEverything(): Promise<void> {
  try {
    localStorage.removeItem('card-crate.imports.v1')
    localStorage.removeItem('card-crate.import.pending.v1')
    localStorage.removeItem('card-crate.notified.v1')
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(SETTINGS_KEY)
    localStorage.removeItem(MIGRATED)
    localStorage.removeItem('card-crate.sealed')
    localStorage.removeItem('card-crate.lock')
    localStorage.removeItem('card-crate.meta.lock')
  } catch {
    /* nothing else to clean */
  }
  if (!hasIdb()) return
  const db = await openDb()
  const tx = db.transaction([CARDS, META, SEALED], 'readwrite')
  tx.objectStore(CARDS).clear()
  tx.objectStore(META).clear()
  tx.objectStore(SEALED).clear()
  await new Promise<void>((resolve) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
  })
}

// Switching the PIN, the encrypted snapshot and the plain rows must be all-or-nothing.
export async function commitLock(config:import('./crypto.ts').LockConfig|null, cards:GiftCard[], sealed:string|null, imports:string|null) {
  if(!hasIdb())throw new Error('IndexedDB required to change app lock')
  const db=await openDb()
  const tx=db.transaction([CARDS,META,SEALED],'readwrite')
  const store=tx.objectStore(CARDS)
  try {
    store.clear()
    if(!sealed)for(const card of cards)store.put(card)
    const meta=tx.objectStore(META)
    if(config)meta.put(config,'lock')
    else meta.delete('lock')
    if(imports)meta.put(imports,'import-log')
    else meta.delete('import-log')
    if(sealed)tx.objectStore(SEALED).put(sealed,'vault')
    else tx.objectStore(SEALED).delete('vault')
  }catch(err){tx.abort();throw err}
  await new Promise<void>((resolve,reject)=>{
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(tx.error??new Error('Lock change cancelled'))
  })
}
