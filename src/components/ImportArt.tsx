/**
 * The four ways into the album, drawn rather than emoji'd: a pasted list, a
 * screenshot, a screen recording and a hand-filled card. Same ink outline and
 * flat sticker fill as the shelf art, so the import sheet belongs to the album.
 */
type ImportArtKind = 'paste' | 'photo' | 'video' | 'manual'

const FIELD: Record<ImportArtKind, string> = {
  paste: 'var(--yellow)',
  photo: 'var(--teal)',
  video: 'var(--violet)',
  manual: 'var(--mint)',
}

export function ImportArt({ kind }: { kind: ImportArtKind }) {
  return (
    <svg
      className={`importart importart--${kind}`}
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3.5" y="3.5" width="41" height="41" rx="11" fill={FIELD[kind]} opacity="0.55" />

      {kind === 'paste' && (
        <>
          <path d="M14 11h14l7 7v18a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V14a3 3 0 0 1 3-3z" fill="var(--card)" />
          <path d="M28 11v7h7" />
          <path d="M16 24h13M16 29h13M16 34h8" />
          <path d="M18 8h9v5h-9z" fill="var(--pink)" />
        </>
      )}

      {kind === 'photo' && (
        <>
          <rect x="10" y="13" width="28" height="22" rx="4" fill="var(--card)" />
          <path d="M22 13v22" />
          <path d="M14 20h5M14 24h5M28 20h6M28 24h4" />
          <circle cx="31" cy="30" r="2.4" fill="var(--pink)" />
          <path d="M10 39h28" />
        </>
      )}

      {kind === 'video' && (
        <>
          <rect x="9" y="12" width="30" height="24" rx="4" fill="var(--card)" />
          <path d="M9 19h30M9 29h30" />
          <path d="M14 12v7M22 12v7M30 12v7M14 29v7M22 29v7M30 29v7" />
          <path d="M20 19.5l9 4.5-9 4.5z" fill="var(--ink)" stroke="none" />
        </>
      )}

      {kind === 'manual' && (
        <>
          <path d="M12 15h15l8 8v16H12z" fill="var(--card)" />
          <path d="M27 15v8h8" />
          <path d="M16 29h9M16 34h6" />
          <path d="M28 36l12-12 4 4-12 12-5 1z" fill="var(--card)" />
          <path d="M37 24l4 4" />
        </>
      )}
    </svg>
  )
}
