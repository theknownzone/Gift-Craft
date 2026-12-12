import { useEffect, useRef, useState } from 'react'
import type { Translate } from '../lib/i18n'
import { fileSizeLabel, uploadPercent } from '../lib/uploadProgress'
import { LockIcon } from './Icons'

type Props = {
  name: string
  size: number
  state: 'reading' | 'done'
  reduceMotion: boolean
  onCancel: () => void
  t: Translate
}

/**
 * The one dark surface in the app: a picked file being read. The bar is a CSS
 * animation (cheap on a phone) and the number follows it on a 90ms tick, so a
 * long list never re-renders the screen sixty times a second.
 */
export function UploadCard({ name, size, state, reduceMotion, onCancel, t }: Props) {
  const [percent, setPercent] = useState(reduceMotion ? 100 : 4)
  const started = useRef(0)

  useEffect(() => {
    if (state !== 'reading') {
      setPercent(100)
      return
    }
    if (reduceMotion) {
      setPercent(100)
      return
    }
    started.current = performance.now()
    const tick = window.setInterval(() => {
      setPercent(uploadPercent(performance.now() - started.current))
    }, 90)
    return () => window.clearInterval(tick)
  }, [state, reduceMotion])

  const ext = name.split('.').pop()?.slice(0, 4).toUpperCase() || 'TXT'

  return (
    <div
      className={`uploadcard ${state === 'reading' ? 'is-reading' : 'is-done'}${
        reduceMotion ? ' is-still' : ''
      }`}
      role="status"
      aria-live="polite"
      aria-label={`${name}, ${state === 'reading' ? t('upload.reading') : t('upload.done')}`}
    >
      <button
        type="button"
        className="uploadcard__close"
        onClick={onCancel}
        aria-label={t('upload.remove')}
      >
        ×
      </button>
      <div className="uploadcard__top">
        <span className="uploadcard__file" aria-hidden="true">
          <span className="uploadcard__badge">{ext}</span>
        </span>
        <span className="uploadcard__meta">
          <span className="uploadcard__name">{name}</span>
          <span className="uploadcard__size">{fileSizeLabel(size)}</span>
        </span>
      </div>
      <div className="uploadcard__bar">
        <span className="uploadcard__head">
          <span className="uploadcard__spinner" aria-hidden="true" />
          <span className="uploadcard__state">
            {state === 'reading' ? t('upload.reading') : t('upload.done')}
          </span>
          <b className="uploadcard__percent">{Math.round(percent)}%</b>
        </span>
        <span className="uploadcard__track" aria-hidden="true">
          <span className="uploadcard__fill" style={{ width: `${percent}%` }} />
        </span>
      </div>
      <p className="uploadcard__note">
        <LockIcon size={13} />
        {t('upload.kept')}
      </p>
    </div>
  )
}
