/**
 * Update checks talk to GitHub Releases, read-only and anonymous. No voucher
 * data, no account token and no device identifier is ever sent: the request is
 * a plain GET of the latest published release.
 *
 * Configuration is build-time (`VITE_UPDATE_REPO`) so nothing secret lives in
 * the repository; the default is this project's own repository.
 */

/**
 * The APK's `versionName`, which is what a release tag is compared against.
 * `package.json` holds the web package version (0.1.0) and would make every
 * published APK look newer than the copy on the phone, so the Android version
 * is repeated here and `tests/updates.test.ts` fails when the two drift.
 */
export const APP_VERSION = '1.3.20'
export const UPDATE_REPO: string =
  (import.meta.env as Record<string, string | undefined> | undefined)?.VITE_UPDATE_REPO ??
  'theknownzone/Gift-Craft'

export type ReleaseAsset = {
  name: string
  size: number
  url: string
  digest: string | null
}

export type Release = {
  tag: string
  version: string
  notes: string
  publishedAt: string
  pageUrl: string
  apk: ReleaseAsset | null
}

export type CheckResult =
  | { kind: 'available'; release: Release }
  | { kind: 'current'; version: string }
  | { kind: 'error'; message: string }

/** Numeric part-by-part compare, so 1.3.10 is newer than 1.3.9. */
export function compareVersions(a: string, b: string): number {
  const left = a.replace(/^v/i, '').split(/[.-]/)
  const right = b.replace(/^v/i, '').split(/[.-]/)
  const length = Math.max(left.length, right.length)
  for (let index = 0; index < length; index += 1) {
    const one = Number.parseInt(left[index] ?? '0', 10)
    const two = Number.parseInt(right[index] ?? '0', 10)
    if (Number.isNaN(one) || Number.isNaN(two)) {
      const text = (left[index] ?? '').localeCompare(right[index] ?? '')
      if (text !== 0) return text > 0 ? 1 : -1
      continue
    }
    if (one !== two) return one > two ? 1 : -1
  }
  return 0
}

type GitHubRelease = {
  tag_name?: string
  name?: string
  body?: string
  published_at?: string
  html_url?: string
  draft?: boolean
  prerelease?: boolean
  assets?: { name?: string; size?: number; browser_download_url?: string; digest?: string | null }[]
}

export function readRelease(raw: GitHubRelease): Release {
  const tag = raw.tag_name ?? ''
  const version = tag.replace(/^v/i, '')
  const assets = raw.assets ?? []
  const apkAsset = assets.find((asset) => (asset.name ?? '').toLowerCase().endsWith('.apk'))
  return {
    tag,
    version,
    notes: (raw.body ?? '').trim(),
    publishedAt: raw.published_at ?? '',
    pageUrl: raw.html_url ?? `https://github.com/${UPDATE_REPO}/releases`,
    apk: apkAsset
      ? {
          name: apkAsset.name ?? 'CardCrate.apk',
          size: apkAsset.size ?? 0,
          url: apkAsset.browser_download_url ?? '',
          digest: apkAsset.digest ?? null,
        }
      : null,
  }
}

export async function checkForUpdate(current = APP_VERSION, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const response = await fetch(`https://api.github.com/repos/${UPDATE_REPO}/releases/latest`, {
      cache: "no-store",
      signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (response.status === 404) {
      // A missing repository or an unpublished release is not "up to date";
      // saying so would hide a misconfigured update source.
      return { kind: 'error', message: `No published release found at github.com/${UPDATE_REPO}` }
    }
    if (!response.ok) {
      return { kind: 'error', message: `GitHub answered ${response.status}` }
    }
    const raw = (await response.json()) as GitHubRelease
    if (raw.draft || raw.prerelease) return { kind: 'current', version: current }
    const release = readRelease(raw)
    if (!release.version) return { kind: 'error', message: 'Release has no version tag' }
    return compareVersions(release.version, current) > 0
      ? { kind: 'available', release }
      : { kind: 'current', version: current }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    return { kind: 'error', message: 'Could not reach GitHub Releases' }
  }
}

export type Progress = (received: number, total: number) => void

/** Streams the APK and reports real bytes, verifying GitHub's published digest. */
export async function downloadApk(
  asset: ReleaseAsset,
  onProgress: Progress,
  signal?: AbortSignal,
): Promise<{ blob: Blob; verified: boolean }> {
  const response = await fetch(asset.url, { signal })
  if (!response.ok || !response.body) throw new Error(`Download failed (${response.status})`)
  const total = Number(response.headers.get('content-length') ?? asset.size ?? 0)
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let received = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (value) {
      chunks.push(value)
      received += value.byteLength
      onProgress(received, total)
    }
  }
  if (!received || (asset.size > 0 && received !== asset.size)) throw new Error('Incomplete download. Please retry.')
  const blob = new Blob(chunks as BlobPart[], { type: 'application/vnd.android.package-archive' })
  let verified = false
  if (asset.digest?.startsWith('sha256:')) {
    const buffer = await blob.arrayBuffer()
    const hash = await crypto.subtle.digest('SHA-256', buffer)
    const hex = Array.from(new Uint8Array(hash))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
    verified = hex === asset.digest.slice('sha256:'.length).toLowerCase()
    if (!verified) throw new Error('Checksum did not match the published digest')
  }
  return { blob, verified }
}
