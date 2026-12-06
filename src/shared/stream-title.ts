import { useEffect, useState } from 'react'
import { cleanText } from './text'

/** A station's text is short: what comes after this many bytes is not a title. */
const LONGEST = 4080

const decode = (bytes: Uint8Array) => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('latin1').decode(bytes)
  }
}

/** The text of a block of metadata, or null when it says nothing. */
export function titleOf(block: string): string | null {
  const found = /StreamTitle='((?:[^']|'(?!;|$))*)'/.exec(block)?.[1]
  const title = found ? cleanText(found).replace(/\s+/g, ' ').trim() : ''
  return title && title !== '-' ? title.slice(0, 200) : null
}

/** What the station sends inside its sound, when the server lets a browser ask for it. */
async function inStream(url: string, signal: AbortSignal): Promise<string | null> {
  const res = await fetch(url, { headers: { 'Icy-MetaData': '1' }, signal })
  const every = Number(res.headers.get('icy-metaint'))
  if (!res.ok || !res.body || !(every > 0)) {
    void res.body?.cancel().catch(() => {})
    return null
  }
  const reader = res.body.getReader()
  let bytes = new Uint8Array(0)
  const until = async (count: number) => {
    while (bytes.length < count) {
      const { done, value } = await reader.read()
      if (done) return false
      const joined = new Uint8Array(bytes.length + value.length)
      joined.set(bytes)
      joined.set(value, bytes.length)
      bytes = joined
    }
    return true
  }
  try {
    // The sound up to the first block, one byte with its length in sixteens, and the block itself.
    if (!(await until(every + 1))) return null
    const size = bytes[every] * 16
    if (!size || size > LONGEST || !(await until(every + 1 + size))) return null
    return titleOf(decode(bytes.subarray(every + 1, every + 1 + size)).replace(/\0+$/, ''))
  } finally {
    await reader.cancel().catch(() => {})
  }
}

/** What Icecast servers publish about the current track beside the stream itself. */
async function inPlaylist(url: string, signal: AbortSignal): Promise<string | null> {
  const res = await fetch(`${url}.xspf`, { signal })
  if (!res.ok) return null
  const text = await res.text()
  const title = /<track>[\s\S]*?<title>([^<]*)<\/title>/.exec(text)?.[1]
  return title ? cleanText(title).trim() || null : null
}

/** Title of what a radio station is playing now, from its stream. Null when it does not say. */
export async function fetchStreamTitle(url: string, signal?: AbortSignal): Promise<string | null> {
  if (!/^https?:\/\//i.test(url) || /\.m3u8(\?|$)/i.test(url)) return null
  const control = new AbortController()
  signal?.addEventListener('abort', () => control.abort(), { once: true })
  const timer = setTimeout(() => control.abort(), 10_000)
  try {
    return (await inStream(url, control.signal).catch(() => null)) ?? (await inPlaylist(url, control.signal).catch(() => null))
  } finally {
    clearTimeout(timer)
    control.abort()
  }
}

/** The title being played now by the station of this address, looked up every half minute. */
export function useStreamTitle(url: string): string | null {
  const [found, setFound] = useState<{ url: string; title: string | null } | null>(null)
  useEffect(() => {
    const control = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    let silent = false
    const look = async () => {
      const title = await fetchStreamTitle(url, control.signal).catch(() => null)
      if (control.signal.aborted) return
      silent = !title
      setFound({ url, title })
      // A station that says nothing is not asked again and again.
      timer = setTimeout(() => void look(), silent ? 180_000 : 30_000)
    }
    void look()
    return () => {
      control.abort()
      clearTimeout(timer)
    }
  }, [url])
  return found?.url === url ? found.title : null
}
