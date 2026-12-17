import type { GiftCard } from '../types.ts'
import type { Draft } from './voucherImport'

/**
 * Import history and undo. A batch remembers the exact cards it added and a
 * snapshot of each one, so undo can remove only untouched cards and leaves a
 * card that has been spent on or edited since alone (with the reason shown).
 */

const HISTORY_KEY = 'card-crate.imports.v1'
const PENDING_KEY = 'card-crate.import.pending.v1'
const LIMIT = 20

export type ImportedCard = {
  id: string
  brand: string
  code: string
  pin: string
  value: number
}

export type ImportRecord = {
  id: string
  at: string
  label: string
  saved: number
  skipped: number
  review: number
  total: number
  cards: ImportedCard[]
  undoneAt?: string
  undone: number
}

export type PendingImport = {
  at: string
  label: string
  rows: Draft[]
}

const canStore = () => typeof localStorage !== 'undefined'

export function readHistory(): ImportRecord[] {
  if(protectedState)return protectedState.history
  if (!canStore()) return []
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')
    return Array.isArray(parsed) ? (parsed as ImportRecord[]) : []
  } catch {
    return []
  }
}

export function pushHistory(record: ImportRecord): ImportRecord[] {
  const next = [record, ...readHistory()].slice(0, LIMIT)
  if(protectedState)protectedState.history=next
  else if (canStore()) localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
  return next
}

export function markUndone(id: string, removed: number): ImportRecord[] {
  const next = readHistory().map((record) =>
    record.id === id ? { ...record, undoneAt: new Date().toISOString(), undone: removed } : record,
  )
  if(protectedState)protectedState.history=next
  else if (canStore()) localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
  return next
}

export function readPending(): PendingImport | null {
  if(protectedState)return protectedState.pending
  if (!canStore()) return null
  try {
    const parsed = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null')
    if (parsed && Array.isArray(parsed.rows)) return parsed as PendingImport
    return null
  } catch {
    return null
  }
}

export function writePending(value: PendingImport | null) {
  if(protectedState){protectedState.pending=value;return}
  if (!canStore()) return
  if (!value) localStorage.removeItem(PENDING_KEY)
  else localStorage.setItem(PENDING_KEY, JSON.stringify(value))
}

export type UndoPlan = {
  remove: string[]
  keep: { id: string; brand: string; reason: string }[]
}

/**
 * Which cards of a batch can go, and which are protected. A card counts as
 * touched when it has spend history, changed balance, a different PIN or code,
 * or its status moved away from active.
 */
export function planUndo(record: ImportRecord, cards: GiftCard[]): UndoPlan {
  const byId = new Map(cards.map((card) => [card.id, card]))
  const plan: UndoPlan = { remove: [], keep: [] }
  for (const snapshot of record.cards) {
    const card = byId.get(snapshot.id)
    if (!card) continue
    if (card.importBatch !== record.id) {
      plan.keep.push({ id: card.id, brand: card.brand, reason: 'added by a later import' })
      continue
    }
    if ((card.spends?.length ?? 0) > 0) {
      plan.keep.push({ id: card.id, brand: card.brand, reason: 'has spend history' })
      continue
    }
    if (card.status !== 'active') {
      plan.keep.push({ id: card.id, brand: card.brand, reason: `marked ${card.status}` })
      continue
    }
    if (Math.abs(card.value - snapshot.value) > 0.009) {
      plan.keep.push({ id: card.id, brand: card.brand, reason: 'balance changed' })
      continue
    }
    if ((card.pin || '') !== (snapshot.pin || '') || (card.code || '') !== (snapshot.code || '')) {
      plan.keep.push({ id: card.id, brand: card.brand, reason: 'edited since import' })
      continue
    }
    plan.remove.push(card.id)
  }
  return plan
}

type ImportState={history:ImportRecord[],pending:PendingImport|null}
let protectedState:ImportState|null=null
export function importState():ImportState {
  return {history:readHistory(),pending:readPending()}
}
export function protectImports(state:ImportState){
  protectedState=state
  try{
    localStorage.removeItem(HISTORY_KEY)
    localStorage.removeItem(PENDING_KEY)
  }catch{/* Web storage may be unavailable */}
}
export function releaseImports(){
  if(!protectedState)return
  const state=protectedState
  protectedState=null
  if(canStore()){
    localStorage.setItem(HISTORY_KEY,JSON.stringify(state.history))
    writePending(state.pending)
  }
}
export function forgetImports(){protectedState=null}
