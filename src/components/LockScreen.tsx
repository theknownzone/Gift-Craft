import { useEffect, useState } from 'react'
import { LockIcon } from './Icons'

type Props = {
  canBiometric: boolean
  onUnlock: (pin: string) => Promise<string | null>
  onBiometric: () => Promise<void>
  onReset: () => void
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del']

/**
 * The lock screen: a keypad, no hints about what is behind it, and a fingerprint
 * shortcut when the vault key is still in memory from this session.
 */
export function LockScreen({ canBiometric, onUnlock, onBiometric, onReset }: Props) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [shake, setShake] = useState(0)

  useEffect(() => {
    setPin('')
    setError('')
  }, [])

  async function submit(candidate: string) {
    if (candidate.length < 4 || busy) return
    setBusy(true)
    const problem = await onUnlock(candidate)
    setBusy(false)
    if (problem) {
      setError(problem)
      setShake((value) => value + 1)
      setPin('')
    }
  }

  function press(key: string) {
    if (key === 'del') {
      setPin((value) => value.slice(0, -1))
      return
    }
    if (key === 'bio') {
      void onBiometric()
      return
    }
    if (pin.length >= 6) return
    const next = pin + key
    setPin(next)
    setError('')
    if (next.length === 6) void submit(next)
  }

  return (
    <div className="lock" role="dialog" aria-modal="true" aria-label="Unlock Card Crate">
      <div className={`lock__panel ${shake ? 'is-shaking' : ''}`} key={shake}>
        <div className="lock__mark" aria-hidden="true">
          <LockIcon size={26} />
        </div>
        <h1 className="lock__title">Card Crate is locked</h1>
        <p className="lock__sub">Your codes are sealed on this device. Enter the PIN to open the vault.</p>

        <div className="lock__dots" role="status" aria-live="polite" aria-label={`${pin.length} of 6 digits`}>
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index} className={index < pin.length ? 'is-on' : ''} />
          ))}
        </div>

        {error && (
          <p className="lock__error" role="alert">
            {error}
          </p>
        )}

        <div className="lock__pad">
          {KEYS.map((key) => {
            if (key === 'bio') {
              return canBiometric ? (
                <button key={key} type="button" className="lock__key lock__key--bio" onClick={() => press(key)} aria-label="Unlock with fingerprint">
                  <LockIcon size={20} />
                </button>
              ) : (
                <span key={key} />
              )
            }
            return (
              <button key={key} type="button" className="lock__key" onClick={() => press(key)} aria-label={key === 'del' ? 'Delete digit' : key}>
                {key === 'del' ? '⌫' : key}
              </button>
            )
          })}
        </div>

        <div className="lock__actions">
          <button
            type="button"
            className="btn btn--primary btn--block"
            disabled={pin.length < 4 || busy}
            onClick={() => void submit(pin)}
          >
            {busy ? 'Opening…' : 'Unlock'}
          </button>
          <button type="button" className="link link--danger" onClick={onReset}>
            Forgot the PIN — reset the vault
          </button>
        </div>
      </div>
    </div>
  )
}
