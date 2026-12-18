import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { afterEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  APP_VERSION,
  UPDATE_REPO,
  checkForUpdate,
  compareVersions,
  downloadApk,
  readRelease,
} from '../src/lib/updates.ts'

const realFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = realFetch
})

function stubFetch(handler: (url: string) => Response | Promise<Response>): void {
  globalThis.fetch = ((input: string | URL | Request) =>
    Promise.resolve(handler(String(input)))) as typeof fetch
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

test('1.3.10 is newer than 1.3.9, so version compare is not lexicographic', () => {
  assert.equal(compareVersions('1.3.10', '1.3.9'), 1)
  assert.equal(compareVersions('v1.3.10', '1.3.10'), 0)
  assert.equal(compareVersions('1.2.0', '1.3.0'), -1)
  assert.equal(compareVersions('1.3', '1.3.0'), 0)
})

test('the installed version is the Android versionName, not package.json', () => {
  const gradle = readFileSync(
    fileURLToPath(new URL('../android/app/build.gradle.kts', import.meta.url)),
    'utf8',
  )
  const versionName = gradle.match(/versionName\s*=\s*"([^"]+)"/)?.[1]
  assert.ok(versionName, 'android/app/build.gradle.kts has no versionName')
  assert.equal(
    APP_VERSION,
    versionName,
    'src/lib/updates.ts APP_VERSION must match the APK versionName, or every release looks newer than the phone',
  )
  const pkg = JSON.parse(
    readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf8'),
  ) as { version: string }
  assert.notEqual(
    APP_VERSION,
    pkg.version,
    'package.json holds the web package version and must not drive update checks',
  )
})

test('a release with no tag is rejected instead of compared', () => {
  const release = readRelease({ body: 'notes', assets: [] })
  assert.equal(release.version, '')
  assert.equal(release.apk, null)
})

test('the APK asset is found by extension and keeps its digest', () => {
  const release = readRelease({
    tag_name: 'v1.3.11',
    body: '  Fixes  ',
    published_at: '2026-12-12T10:00:00Z',
    html_url: 'https://github.com/example/card-crate/releases/tag/v1.3.11',
    assets: [
      { name: 'checksums.txt', size: 120, browser_download_url: 'https://example.test/sums' },
      {
        name: 'CardCrate-1.3.11.APK',
        size: 24_000_000,
        browser_download_url: 'https://example.test/app.apk',
        digest: 'sha256:abc123',
      },
    ],
  })
  assert.equal(release.tag, 'v1.3.11')
  assert.equal(release.version, '1.3.11')
  assert.equal(release.notes, 'Fixes')
  assert.deepEqual(release.apk, {
    name: 'CardCrate-1.3.11.APK',
    size: 24_000_000,
    url: 'https://example.test/app.apk',
    digest: 'sha256:abc123',
  })
})

test('a release without an APK reports no asset rather than a broken link', () => {
  const release = readRelease({ tag_name: 'v1.3.11', assets: [{ name: 'notes.md', size: 40 }] })
  assert.equal(release.apk, null)
  assert.equal(release.version, '1.3.11')
})

test('an unpublished repository is an error, never "you are up to date"', async () => {
  stubFetch(() => json({ message: 'Not Found' }, 404))
  const result = await checkForUpdate('1.3.11')
  assert.equal(result.kind, 'error')
  assert.match(result.kind === 'error' ? result.message : '', new RegExp(UPDATE_REPO))
})

test('a GitHub failure names the status instead of looking current', async () => {
  stubFetch(() => json({ message: 'boom' }, 503))
  const result = await checkForUpdate('1.3.11')
  assert.deepEqual(result, { kind: 'error', message: 'GitHub answered 503' })
})

test('a newer tag offers the download, an equal tag stays current', async () => {
  stubFetch(() =>
    json({
      tag_name: 'v1.3.12',
      body: 'Notes',
      assets: [{ name: 'CardCrate-1.3.12.apk', size: 10, browser_download_url: 'https://x.test/a.apk' }],
    }),
  )
  const newer = await checkForUpdate('1.3.11')
  assert.equal(newer.kind, 'available')

  stubFetch(() => json({ tag_name: 'v1.3.11', assets: [] }))
  const same = await checkForUpdate('1.3.11')
  assert.deepEqual(same, { kind: 'current', version: '1.3.11' })
})

test('drafts and prereleases are not offered as stable updates', async () => {
  stubFetch(() => json({ tag_name: 'v2.0.0', draft: true, assets: [] }))
  const draft = await checkForUpdate('1.3.11')
  assert.deepEqual(draft, { kind: 'current', version: '1.3.11' })

  stubFetch(() => json({ tag_name: 'v2.0.0', prerelease: true, assets: [] }))
  const beta = await checkForUpdate('1.3.11')
  assert.deepEqual(beta, { kind: 'current', version: '1.3.11' })
})

test('a network failure reads as unreachable, not as an empty release', async () => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
  const result = await checkForUpdate('1.3.11')
  assert.deepEqual(result, { kind: 'error', message: 'Could not reach GitHub Releases' })
})

test('the download reports real bytes and checks the published digest', async () => {
  const bytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hex = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')

  stubFetch(() => new Response(bytes, { status: 200 }))
  const seen: number[] = []
  const good = await downloadApk(
    { name: 'a.apk', size: bytes.byteLength, url: 'https://x.test/a.apk', digest: `sha256:${hex}` },
    (received) => seen.push(received),
  )
  assert.equal(good.verified, true)
  assert.equal(seen.at(-1), bytes.byteLength)

  stubFetch(() => new Response(bytes, { status: 200 }))
  await assert.rejects(
    downloadApk(
      { name: 'a.apk', size: bytes.byteLength, url: 'https://x.test/a.apk', digest: `sha256:${'0'.repeat(64)}` },
      () => {},
    ),
    /Checksum did not match/,
  )
})

test('a chunked download keeps the release size and advances before completion', async () => {
  stubFetch(()=>new Response(new ReadableStream({start(controller){
    controller.enqueue(new Uint8Array([1,2]))
    controller.enqueue(new Uint8Array([3,4,5]))
    controller.close()
  }})))
  const progress:number[][]=[]
  await downloadApk({name:'test.apk',url:'https://x.test/test.apk',digest:null,size:5},(received,total)=>progress.push([received,total]))
  assert.deepEqual(progress,[[2,5],[5,5]])
})
test('a truncated download never offers installation',async()=>{
  stubFetch(()=>new Response(new Uint8Array([1,2])))
  await assert.rejects(downloadApk({name:'test.apk',url:'https://x.test/test.apk',digest:null,size:5},()=>{}),/Incomplete download/)
})
