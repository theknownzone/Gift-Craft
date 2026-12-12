/**
 * The upload card's bar: fast, then honest. It climbs to 92% while the file
 * is being read and only shows 100 when the read really finished, so a big
 * file never claims to be done early.
 */
export const UPLOAD_HOLD_MS = 640

export function uploadPercent(elapsedMs: number): number {
  if (Number.isNaN(elapsedMs) || elapsedMs <= 0) return 4
  return Math.min(92, 4 + (elapsedMs / UPLOAD_HOLD_MS) * 88)
}

export function fileSizeLabel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  const kb = bytes / 1024
  return `${kb < 100 ? kb.toFixed(1) : Math.round(kb)} KB`
}
