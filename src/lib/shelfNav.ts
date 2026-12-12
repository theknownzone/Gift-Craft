import type { Category } from '../types.ts'

/**
 * Which band the shelf is showing and which merchant folder is open inside it.
 *
 * These two were separate states in the app, and the category chips only wrote
 * the band. Tapping Travel while Nykaa was open left `folder` pointing at Nykaa,
 * so the chip said Travel, the heading said Beauty's count and the screen still
 * showed the Nykaa tickets with their zips open. Every way into the shelf now
 * goes through one transition, and a band change always closes the folder —
 * which unmounts the tickets, so the next visit starts masked.
 */
export type ShelfNav = {
  band: Category | 'all'
  folder: string | null
}

export const SHELF_HOME: ShelfNav = { band: 'all', folder: null }

export type ShelfNavAction =
  /** A category chip or a Home shortcut. Always selects; never toggles. */
  | { type: 'band'; key: Category | 'all' }
  /** Opening a merchant folder inside the band that is showing. */
  | { type: 'folder'; key: string }
  /** Closing the folder, keeping the band. */
  | { type: 'closeFolder' }
  /** "Everything": back to the whole album. */
  | { type: 'closeBand' }
  /** "Show all vouchers": flat list, folder closed, band kept. */
  | { type: 'flat' }
  /** Android/desktop Back: folder first, then band. */
  | { type: 'back' }

export function shelfNav(state: ShelfNav, action: ShelfNavAction): ShelfNav {
  switch (action.type) {
    case 'band':
      return { band: action.key, folder: null }
    case 'folder':
      return { band: state.band, folder: action.key }
    case 'closeFolder':
    case 'flat':
      return { band: state.band, folder: null }
    case 'closeBand':
      return SHELF_HOME
    case 'back':
      if (state.folder) return { band: state.band, folder: null }
      if (state.band !== 'all') return SHELF_HOME
      return state
  }
}

/**
 * How many history steps the shelf itself owns, so Back can undo a folder or a
 * band before it leaves the page.
 */
export function shelfDepth(state: ShelfNav): number {
  return (state.folder ? 1 : 0) + (state.band !== 'all' ? 1 : 0)
}

/** True when a tap on `key` must close the folder rather than keep it. */
export function closesFolder(state: ShelfNav, key: Category | 'all'): boolean {
  return state.band !== key || state.folder !== null
}
