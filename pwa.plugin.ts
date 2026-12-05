import { existsSync, readdirSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { webClip } from './packaging/ios/webclip'
import { openFromNotice } from './src/shared/alarm/notice-click'
import { strategy } from './src/shared/offline/strategy'

const worker = (cache: string, files: string[]) => `
const CACHE = ${JSON.stringify(cache)}
const FILES = ${JSON.stringify(files)}
const strategy = ${strategy.toString()}
const openFromNotice = ${openFromNotice.toString()}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(openFromNotice(self.clients, self.registration.scope))
})

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('rg-shell-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()))
})
self.addEventListener('fetch', (event) => {
  const { request } = event
  const mode = request.method === 'GET' ? strategy(request.url, self.registration.scope) : 'bypass'
  if (mode === 'bypass') return
  event.respondWith((async () => {
    const cache = await caches.open(CACHE)
    const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true })
    if (mode === 'cache-first' && cached) return cached
    try {
      const response = await fetch(request)
      if (response.ok) await cache.put(request, response.clone())
      return response
    } catch (error) {
      if (cached) return cached
      throw error
    }
  })())
})
`

/** Emits a service worker that precaches the app shell and the catalog data. */
export function pwa(version: string): Plugin {
  return {
    name: 'offline-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle).filter((f) => !f.endsWith('.map') && !f.endsWith('.wasm'))
      const feeds = existsSync('public/data/feeds') ? readdirSync('public/data/feeds').map((f) => `data/feeds/${f}`) : []
      const files = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'data/sources.json', ...feeds, ...assets]
      const cache = `rg-shell-${version}-${Date.now()}`
      const profile = webClip({ url: 'https://patchamama.github.io/radio-tv-streaming/', label: 'Radio TV', icon: readFileSync('public/icon-180.png') })
      this.emitFile({ type: 'asset', fileName: 'radio-tv-streaming.mobileconfig', source: profile })
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) })
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker(cache, [...new Set(files)]) })
    },
  }
}

const POLICY = [
  "default-src 'self'",
  // The speech model runtime is WebAssembly, loaded by Transformers.js from jsDelivr.
  "script-src 'self' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net https://sdk.scdn.co",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data: blob:",
  "media-src 'self' https: blob: data:",
  // A language model may run on the reader's own computer, which speaks plain http.
  "connect-src 'self' https: blob: data: http://localhost:* http://127.0.0.1:*",
  'frame-src https://www.youtube-nocookie.com https://www.arte.tv https://secure-embed.rtve.es https://open.spotify.com https://sdk.scdn.co',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

/** Production only: the development server needs inline scripts. */
export const securityPolicy = (): Plugin => ({
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' }],
})
