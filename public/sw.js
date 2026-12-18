/* Card Crate service worker: offline shell, install prompts, reminder taps. */
const CACHE = 'card-crate-jacket21-sfx4-photo3-intro-live-pocket-vault-8'
const posters = 'food fashion groceries shopping travel beauty electronics entertainment gaming apps other'
  .split(' ').map(category => '/covers/cat-' + category + '.webp')
const pocket = [
  '/pocket/score.m4a', '/pocket/inter.ttf', '/pocket/caveat.woff2', '/pocket/ibm-plex-mono.woff2',
  ...Array.from({length:12},(_,i)=>'/pocket/n'+i+'.webp'),
  ...['head','row3','row9','row19','row21','row23'].map(name=>'/pocket/'+name+'.png'),
  '/fonts/gabarito.woff2',
]
const SHELL = [...posters, '/props/dollars.webp', '/props/noodles.webp','/props/rice.webp','/props/greens.webp','/props/bags.webp', '/props/cash.webp', '/brand/amazon.png', '/brand/myntra.png', '/brand/fk.png', '/brand/swiggy.png', '/crate-sfx-v4.wav', '/', '/index.html', '/icon.svg', '/crato-192.png', '/crato-512.png', '/crato-mask.png', '/manifest.webmanifest']
// The OCR engine is ~11 MB of wasm and model files; a phone on a slow link
// re-downloading them at every launch sits minutes on "Starting the reader".
// They only change when the vendored tesseract version changes: bump
// ENGINE_CACHE together with public/tesseract and public/tessdata.
const ENGINE_CACHE = 'card-crate-engine-v3'
const ENGINE_PATHS = ['/tesseract/', '/tessdata/']

/** A core file shipped gzipped beside its raw copy (see scripts/vendor-ocr.mjs). */
const isWasmCore = (pathname) =>
  pathname.startsWith('/tesseract/') && (pathname.endsWith('.wasm') || pathname.endsWith('.wasm.js'))

/**
 * Answer an engine file from its .gz twin (wasm cores) or raw copy, reading the
 * bytes into memory first: answering a large response while the cache also
 * consumes it fails the page's fetch. The browser cannot ask for
 * Content-Encoding on a worker's own fetch, so this is what keeps the first
 * engine start at ~2.5 MB instead of ~6.8 MB on a slow phone link.
 */
async function cacheEngineFile(request, url) {
  const type = url.pathname.endsWith('.wasm.js')
    ? 'text/javascript'
    : url.pathname.endsWith('.wasm')
      ? 'application/wasm'
      : url.pathname.endsWith('.traineddata.gz')
        ? 'application/gzip'
        : 'application/octet-stream'
  const key = new Request(new URL(url.pathname, url.origin))
  let bytes = null
  if (isWasmCore(url.pathname) && typeof DecompressionStream !== 'undefined') {
    try {
      const packed = await fetch(`${url.origin}${url.pathname}.gz`)
      if (packed.ok && packed.body) {
        bytes = await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      }
    } catch {
      bytes = null
    }
  }
  if (!bytes) {
    const plain = await fetch(request)
    if (!plain.ok) return plain
    bytes = await plain.arrayBuffer()
    const rawType = plain.headers.get('Content-Type')
    const response = new Response(bytes, { headers: rawType ? { 'Content-Type': rawType } : undefined })
    const cache = await caches.open(ENGINE_CACHE)
    await cache.put(key, response.clone()).catch(() => undefined)
    return response
  }
  const response = new Response(bytes, { headers: { 'Content-Type': type } })
  const cache = await caches.open(ENGINE_CACHE)
  await cache.put(key, response.clone()).catch(() => undefined)
  return response
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(async (cache) => {
        await cache.addAll(SHELL)
        // On first visit the hashed bundles loaded before the worker claimed the page.
        const html = await (await cache.match('/index.html')).text()
        const paths = [...html.matchAll(/(?:src|href)="(\/(?:assets|fonts)\/[^"]+)"/g)].map(m => m[1])
        await cache.addAll([...new Set(paths)])
        const brands = 'amazon blinkit bms croma fk mmt myntra nykaa play swiggy zepto zomato'
          .split(' ').map(name => '/brand/' + name + '.png')
        const art = 'burger handbag produce bags luggage perfume headphones popcorn controller phone present starbucks blinkit zepto croma makemytrip zomato swiggy amazon flipkart bookmyshow myntra nykaa lenskart chicken sandwich tacos coldcoffee chai grill sweets bigbasket taxi scooter bus train hotel cottage music video console handheld gamingheadset payments sofa gold sport jacket ribbon'
          .split(' ').map(name => '/covers/' + name + '.webp')
        await Promise.all([...brands, ...art, ...pocket, ...'crate tickets rupee clock pink wrapped piggy coins paint bell lock sound'.split(' ').map(name=>'/props/'+name+'.webp'), '/covers/bigbasket.svg', '/covers/lenskart.svg',
          '/generated/hero-props.jpg', '/generated/dark-crate.jpg'].map(path => cache.add(path).catch(() => undefined)))
      })
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('card-crate-') && key !== CACHE && key !== ENGINE_CACHE)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Pages: always try the network so a new build shows up, fall back offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put('/index.html', copy)).catch(() => undefined)
          return response
        })
        .catch(() => caches.match('/index.html').then((hit) => hit ?? Response.error())),
    )
    return
  }

  // Fonts, icons and hashed bundles rarely change: cache first, then network.
  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit
      if (ENGINE_PATHS.some((prefix) => url.pathname.startsWith(prefix))) {
        return cacheEngineFile(request, url)
      }
      return fetch(request).then((response) => {
        if (response.ok && (url.pathname.startsWith('/pocket/') || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/fonts/') || url.pathname.startsWith('/covers/') || url.pathname.startsWith('/brand/'))) {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined)
        }
        return response
      })
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const existing = windows.find((client) => 'focus' in client)
      if (existing) return existing.focus()
      return self.clients.openWindow('/#/home')
    }),
  )
})
