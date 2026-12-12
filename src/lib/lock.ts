import {
  cryptoAvailable,
  deriveKey,
  fromBase64,
  openText,
  quickDigest,
  randomSalt,
  sealText,
  toBase64,
  type LockConfig,
} from './crypto.ts'

export type { LockConfig }
import { readMeta, writeMeta } from './db.ts'

export const LOCK_KEY = 'lock'
const CHECK_PHRASE = 'card-crate-unlocked'

export type UnlockResult = { ok: true; key: CryptoKey | null } | { ok: false; reason: string }

export async function readLock(): Promise<LockConfig | null> {
  return readMeta<LockConfig>(LOCK_KEY)
}

export async function createLock(
  pin: string,
  autoLockMinutes = 2,
): Promise<{ config: LockConfig; key: CryptoKey | null }> {
  const salt = randomSalt()
  if (!cryptoAvailable()) {
    const config: LockConfig = {
      salt,
      iterations: 0,
      check: quickDigest(`${salt}:${pin}`),
      encrypted: false,
      autoLockMinutes,
      biometricId: null,
      createdAt: new Date().toISOString(),
    }
    await writeMeta(LOCK_KEY, config)
    return { config, key: null }
  }
  const key = await deriveKey(pin, salt)
  const config: LockConfig = {
    salt,
    iterations: 210_000,
    check: await sealText(CHECK_PHRASE, key),
    encrypted: true,
    autoLockMinutes,
    biometricId: null,
    createdAt: new Date().toISOString(),
  }
  await writeMeta(LOCK_KEY, config)
  return { config, key }
}

export async function unlockWithPin(pin: string, config: LockConfig): Promise<UnlockResult> {
  if (config.encrypted === false) {
    return quickDigest(`${config.salt}:${pin}`) === config.check
      ? { ok: true, key: null }
      : { ok: false, reason: 'That PIN is not right.' }
  }
  try {
    const key = await deriveKey(pin, config.salt, config.iterations)
    const phrase = await openText(config.check, key)
    if (phrase !== CHECK_PHRASE) return { ok: false, reason: 'That PIN is not right.' }
    return { ok: true, key }
  } catch {
    return { ok: false, reason: 'That PIN is not right.' }
  }
}


export async function removeLock(): Promise<void> {
  await writeMeta(LOCK_KEY, null)
}

/** Change how long the vault waits before it asks for the PIN again. */
export async function setAutoLockMinutes(minutes: number): Promise<LockConfig | null> {
  const config = await readLock()
  if (!config) return null
  const next: LockConfig = { ...config, autoLockMinutes: Math.max(1, Math.round(minutes)) }
  await writeMeta(LOCK_KEY, next)
  return next
}

/* ----------------------------------------------------------------------------
   WebAuthn: the fingerprint/face check is a second way into a vault whose key is
   already in memory after auto-lock. A cold start always needs the PIN, because
   a platform authenticator cannot hand back a PBKDF2 key.
---------------------------------------------------------------------------- */

export function biometricSupported(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) return Promise.resolve(false)
  return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false)
}

export async function enrolBiometric(config: LockConfig): Promise<LockConfig | null> {
  if (!(await biometricSupported())) return null
  const challenge = new Uint8Array(32)
  crypto.getRandomValues(challenge)
  const userId = new Uint8Array(16)
  crypto.getRandomValues(userId)
  try {
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'Card Crate' },
        user: { id: userId, name: 'card-crate', displayName: 'Card Crate vault' },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
        timeout: 60_000,
      },
    })) as PublicKeyCredential | null
    if (!credential) return null
    const next: LockConfig = { ...config, biometricId: toBase64(new Uint8Array(credential.rawId)) }
    await writeMeta(LOCK_KEY, next)
    return next
  } catch {
    return null
  }
}

export async function biometricUnlock(config: LockConfig): Promise<boolean> {
  if (!config.biometricId) return false
  const challenge = new Uint8Array(32)
  crypto.getRandomValues(challenge)
  try {
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [{ id: fromBase64(config.biometricId), type: 'public-key' }],
        userVerification: 'required',
        timeout: 60_000,
      },
    })
    return Boolean(assertion)
  } catch {
    return false
  }
}
