import { mkdirSync, writeFileSync } from 'node:fs'
import type { Source } from '../src/shared/types'

const LARGEST = 1024 * 1024
const agent = { 'user-agent': 'radio-tv-streaming' }

/** What kind of picture the bytes are and how large; null for anything else. */
export function imageKind(b: Buffer): { ext: string; pixels: number } | null {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { ext: 'png', pixels: b.readUInt32BE(16) * b.readUInt32BE(20) }
  if (b.length > 10 && b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 <= b.length && b[i] === 0xff; i += 2 + b.readUInt16BE(i + 2)) {
      if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return { ext: 'jpg', pixels: b.readUInt16BE(i + 5) * b.readUInt16BE(i + 7) }
    }
    return null
  }
  if (b.length > 10 && b.toString('ascii', 0, 3) === 'GIF') return { ext: 'gif', pixels: b.readUInt16LE(6) * b.readUInt16LE(8) }
  if (b.length > 30 && b.toString('ascii', 8, 12) === 'WEBP') return { ext: 'webp', pixels: 256 * 256 }
  if (b.length > 8 && b.readUInt32BE(0) === 0x00000100) return { ext: 'ico', pixels: (b[6] || 256) * (b[7] || 256) }
  return null
}

export function touchIcon(html: string, page: string) {
  const link = html.match(/<link[^>]+rel=["']apple-touch-icon[^"']*["'][^>]*>/i)?.[0]
  return new URL(link?.match(/href=["']([^"']+)["']/i)?.[1] ?? '/apple-touch-icon.png', page).href
}

async function get(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: agent })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const bytes = Buffer.from(await res.arrayBuffer())
  if (bytes.length > LARGEST) throw new Error('too large')
  return { bytes, url: res.url }
}

/** Keeps the largest picture of every channel with the site, where every browser may read it. */
export async function saveCovers(sources: Source[]) {
  mkdirSync('public/data/covers', { recursive: true })
  const kept: Record<string, string> = {}
  const queue = sources.filter((s) => /^[\w-]+$/.test(s.id))
  const work = async () => {
    for (let source = queue.pop(); source; source = queue.pop()) {
      const { logo, homepage } = source
      const addresses = [
        async () => logo,
        async () => {
          if (!homepage) return undefined
          const page = await get(homepage)
          return touchIcon(page.bytes.toString('utf8'), page.url)
        },
      ]
      let best: { bytes: Buffer; ext: string; pixels: number } | null = null
      for (const address of addresses) {
        try {
          const url = await address()
          if (!url) continue
          const { bytes } = await get(url)
          const kind = imageKind(bytes)
          if (kind && (!best || kind.pixels > best.pixels)) best = { bytes, ...kind }
        } catch {
          // A channel without a picture gets a cover with its name only.
        }
      }
      if (!best) continue
      kept[source.id] = `${source.id}.${best.ext}`
      writeFileSync(`public/data/covers/${kept[source.id]}`, best.bytes)
    }
  }
  await Promise.all(Array.from({ length: 8 }, work))
  writeFileSync('public/data/covers.json', JSON.stringify(kept))
  console.log(`covers: ${Object.keys(kept).length} of ${sources.length}`)
}
