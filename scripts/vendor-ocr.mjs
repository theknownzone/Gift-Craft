// Copies the OCR engine from node_modules into public/ so the browser can load
// it from our own origin (no CDN, works offline, nothing leaves the device).
import { gzipSync } from 'node:zlib'
import { copyFile, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public')

const FILES = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'tesseract/worker.min.js'],
  ['assets/ocr/eng.traineddata', 'tessdata/eng.traineddata'],
]

const CORES = [
  'tesseract-core-relaxedsimd-lstm.wasm.js',
  'tesseract-core-relaxedsimd-lstm.wasm',
  'tesseract-core-simd-lstm.wasm.js',
  'tesseract-core-simd-lstm.wasm',
  'tesseract-core-lstm.wasm.js',
  'tesseract-core-lstm.wasm',
]

for (const core of CORES) FILES.push([`node_modules/tesseract.js-core/${core}`, `tesseract/${core}`])

async function exists(path) {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

let copied = 0
for (const [from, to] of FILES) {
  const source = join(root, from)
  if (!(await exists(source))) {
    console.warn(`[vendor-ocr] missing ${from} — run npm install`)
    continue
  }
  const target = join(out, to)
  await mkdir(dirname(target), { recursive: true })
  await copyFile(source, target)
  copied++
}

const leftovers = await readdir(join(out, 'tesseract')).catch(() => [])
console.log(`[vendor-ocr] ${copied} files in public/ (${leftovers.length} engine files)`)

// The worker fetches eng.traineddata.gz when the `gzip` option is on: half the
// bytes over a slow phone link, decompressed after the fetch.
const model = join(out, 'tessdata/eng.traineddata')
const gz = join(out, 'tessdata/eng.traineddata.gz')
await writeFile(gz, gzipSync(await readFile(model), { level: 9 }))
console.log(`[vendor-ocr] wrote tessdata/eng.traineddata.gz`)

// The wasm core is the other big download. The worker fetches it itself, so the
// service worker ships a .gz beside each file and decompresses it in public/sw.js
// after the download: ~2.5 MB instead of ~6.8 MB on the first engine start.
for (const core of CORES) {
  const raw = join(out, 'tesseract', core)
  if (!(await exists(raw))) continue
  await writeFile(`${raw}.gz`, gzipSync(await readFile(raw), { level: 9 }))
}
console.log(`[vendor-ocr] wrote tesseract/*.wasm.gz`)
