/**
 * One visible secret at a time.
 *
 * Every TearReveal registers a "mask me" callback here. Opening one claims the
 * stage and masks the rest; the app calls `closeAllReveals()` when the screen
 * changes or the app is backgrounded, so a code is never left open behind a
 * sheet or in a screenshot of the app switcher.
 */

type Closer = () => void

const closers = new Map<string, Closer>()

export function registerReveal(id: string, close: Closer): () => void {
  closers.set(id, close)
  return () => {
    closers.delete(id)
  }
}

export function claimReveal(id: string): void {
  for (const [key, close] of closers) {
    if (key !== id) close()
  }
}

export function closeAllReveals(): void {
  for (const close of closers.values()) close()
}
