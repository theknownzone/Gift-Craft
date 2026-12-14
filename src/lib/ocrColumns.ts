import type { TextLine } from './extract'

type BoxWord = { text: string; bbox: Required<Omit<TextLine, 'text'>> }

// SINGLE_BLOCK can merge two panels into one row. Use the repeated Code
// labels as anchors, keeping payment headers and one-card rows intact.
export function positionedRows(rows: BoxWord[][]): TextLine[] {
  let right: number | undefined
  let first = -1
  for (const [i, words] of rows.entries()) {
    const labels = words.filter(w => /^code[:.]?$/i.test(w.text))
    if (labels.length !== 2) continue
    const [a,b] = labels.map(w => w.bbox)
    if (b.x0 - a.x1 < 2 * (a.y1 - a.y0)) continue
    right = b.x0
    first = i
    break
  }
  const box = (words: BoxWord[]): Required<TextLine> => ({
    text: words.map(w => w.text).join(' ').replace(/\s+/g, ' ').trim(),
    x0: Math.min(...words.map(w => w.bbox.x0)), x1: Math.max(...words.map(w => w.bbox.x1)),
    y0: Math.min(...words.map(w => w.bbox.y0)), y1: Math.max(...words.map(w => w.bbox.y1)),
  })
  return rows.flatMap((words,i) => {
    const full = box(words)
    if (right === undefined || /paid successfully|cashback|transaction id/i.test(full.text)) return [full]
    const anchor = right
    const split = words.findIndex(w => w.bbox.x0 >= anchor - Math.max(6, (w.bbox.y1-w.bbox.y0)*.65))
    if (split <= 0) return [full]
    const gap = words[split].bbox.x0 - words[split-1].bbox.x1
    if (gap < 6 || (i < first && gap < (full.y1-full.y0)*.8 && words[0].text !== words[split].text)) return [full]
    return [box(words.slice(0,split)),box(words.slice(split))]
  })
}
