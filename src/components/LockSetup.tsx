import { useEffect, useState } from 'react'
import { biometricSupported } from '../lib/lock'
import { cryptoAvailable } from '../lib/crypto'
import { LockIcon } from './Icons'

type Props = {
  enrolling: boolean
  onClose: () => void
  onSave: (pin: string, autoLockMinutes: number, biometric: boolean) => Promise<string | null>
}

const LOCK_CHOICES = [1, 2, 5, 15]

/** Set or change the PIN, choose the idle timeout, optionally add a fingerprint. */
export function LockSetup({ enrolling, onClose, onSave }: Props) {
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [minutes, setMinutes] = useState(2)
  const [biometric, setBiometric] = useState(false)
  const [bioAvailable, setBioAvailable] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void biometricSupported().then(setBioAvailable)
  }, [])

  async function submit() {
    if (!/^\d{4,6}$/.test(pin)) {
      setError('Use 4 to 6 digits.')
      return
    }
    if (pin !== confirm) {
      setError('The two PINs do not match.')
      return
    }
    setBusy(true)
    let problem: string | null = null
    try {
      problem = await onSave(pin, minutes, biometric && bioAvailable)
    } catch (error) {
      console.error('lock save threw', error)
      problem = 'The lock could not be created.'
    } finally {
      setBusy(false)
    }
    if (problem) setError(problem)
  }

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="App lock" onMouseDown={onClose}>
      <div className="sheet__panel sheet__panel--form" onMouseDown={(event) => event.stopPropagation()}>
        <header className="sheet__head">
          <div>
            <p className="eyebrow">
              <LockIcon size={13} /> App lock
            </p>
            <h2 className="sheet__title">{enrolling ? 'Change the PIN' : 'Lock the crate'}</h2>
          </div>
          <button type="button" className="link" onClick={onClose}>
            Cancel
          </button>
        </header>

        <p className="sheet__lead">
          The PIN seals every code and balance with AES-GCM on this device. It cannot be recovered — if it is lost,
          the vault has to be reset.
        </p>
        {!cryptoAvailable() && (
          <p className="field-error" role="status">
            This page is not a secure context, so Web Crypto is unavailable: the PIN will gate the app but codes stay
            unencrypted here. Open the app over https to seal them.
          </p>
        )}

        <label className="field-wrap">
          <span className="field-label">New PIN (4–6 digits)</span>
          <input
            className="field field--mono field--pin"
            inputMode="numeric"
            type="password"
            autoComplete="new-password"
            value={pin}
            maxLength={6}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
          />
        </label>
        <label className="field-wrap">
          <span className="field-label">Confirm PIN</span>
          <input
            className="field field--mono field--pin"
            inputMode="numeric"
            type="password"
            autoComplete="new-password"
            value={confirm}
            maxLength={6}
            onChange={(event) => setConfirm(event.target.value.replace(/\D/g, ''))}
          />
        </label>

        <label className="field-wrap">
          <span className="field-label">Lock after inactivity</span>
          <select
            className="field field--select"
            value={minutes}
            onChange={(event) => setMinutes(Number(event.target.value))}
          >
            {LOCK_CHOICES.map((choice) => (
              <option key={choice} value={choice}>
                {choice} {choice === 1 ? 'minute' : 'minutes'}
              </option>
            ))}
          </select>
        </label>

        <label className={`check ${bioAvailable ? '' : 'is-disabled'}`}>
          <input
            type="checkbox"
            checked={biometric}
            disabled={!bioAvailable}
            onChange={(event) => setBiometric(event.target.checked)}
          />
          <span>
            Also unlock with fingerprint or face
            <small>
              {bioAvailable
                ? 'Works after the app locks itself; a cold start still needs the PIN.'
                : 'No platform authenticator on this device.'}
            </small>
          </span>
        </label>

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}

        <div className="sheet__actions">
          <button type="button" className="btn btn--primary btn--grow" disabled={busy} onClick={() => void submit()}>
            {busy ? 'Sealing the vault…' : enrolling ? 'Update PIN' : 'Turn on the lock'}
          </button>
        </div>
      </div>
    </div>
  )
}
