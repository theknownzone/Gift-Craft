/**
 * At-rest encryption for the vault: AES-GCM with a key derived from the user's
 * PIN through PBKDF2. The PIN itself is never stored — only a salt and a sealed
 * check token, so a wrong PIN fails to open the token instead of being compared.
 */
const ITERATIONS = 210_000
const enc = new TextEncoder()
const dec = new TextDecoder()

export type LockConfig = {
  salt: string
  iterations: number
  check: string
  /** False when the page is not a secure context and Web Crypto is missing. */
  encrypted: boolean
  autoLockMinutes: number
  biometricId: string | null
  createdAt: string
}

export function toBase64(bytes: Uint8Array): string {
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

export function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function randomSalt(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return toBase64(bytes)
}

export async function deriveKey(pin: string, salt: string, iterations = ITERATIONS): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromBase64(salt), iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function sealText(text: string, key: CryptoKey): Promise<string> {
  const iv = new Uint8Array(12)
  crypto.getRandomValues(iv)
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text))
  return `${toBase64(iv)}.${toBase64(new Uint8Array(cipher))}`
}

export async function openText(blob: string, key: CryptoKey): Promise<string> {
  const [ivPart, dataPart] = blob.split('.')
  if (!ivPart || !dataPart) throw new Error('Sealed vault is not readable')
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(ivPart) },
    key,
    fromBase64(dataPart),
  )
  return dec.decode(plain)
}

export async function sealJson(value: unknown, key: CryptoKey): Promise<string> {
  return sealText(JSON.stringify(value), key)
}

export async function openJson<T>(blob: string, key: CryptoKey): Promise<T> {
  return JSON.parse(await openText(blob, key)) as T
}

export function cryptoAvailable(): boolean {
  return typeof crypto !== 'undefined' && !!crypto.subtle
}

/**
 * Fallback check for insecure origins (no Web Crypto): a stretched FNV digest so
 * the PIN itself is never stored. The vault cannot be encrypted there, and the
 * settings screen says so.
 */
export function quickDigest(input: string): string {
  let hash = 0x811c9dc5
  for (let round = 0; round < 4096; round++) {
    for (let i = 0; i < input.length; i++) {
      hash ^= input.charCodeAt(i) + round
      hash = Math.imul(hash, 0x01000193) >>> 0
    }
  }
  return hash.toString(16).padStart(8, '0')
}
