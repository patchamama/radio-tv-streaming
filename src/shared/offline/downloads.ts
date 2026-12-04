import { isLocalMusic, MUSIC_CACHE } from '../music/local'

const CACHE = 'rg-downloads'

const store = (url = '') => (typeof caches === 'undefined' ? null : caches.open(isLocalMusic(url) ? MUSIC_CACHE : CACHE))

export async function download(url: string, maxBytes = Infinity): Promise<void> {
  const cache = await store()
  if (!cache) throw new Error('Offline storage is not available')
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  if (Number(res.headers.get('content-length')) > maxBytes) {
    void res.body?.cancel().catch(() => {})
    throw new Error('Too large to keep')
  }
  await cache.put(url, res)
  await navigator.storage?.persist?.()
}

export async function isDownloaded(url: string): Promise<boolean> {
  return !!(await (await store())?.match(url))
}

export async function offlineUrl(url: string): Promise<string | null> {
  const res = await (await store(url))?.match(url)
  return res ? URL.createObjectURL(await res.blob()) : null
}

export async function removeDownload(url: string): Promise<void> {
  await (await store())?.delete(url)
}

/** The addresses kept, or null where the browser has no storage for them. */
export async function savedUrls(): Promise<string[] | null> {
  const cache = await store()
  return cache ? (await cache.keys()).map((request) => request.url) : null
}
