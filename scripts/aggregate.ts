import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { byDate, parseFeed } from '../src/shared/feeds/parse'
import { readText } from '../src/shared/feeds/read'
import type { FeedItem, Source } from '../src/shared/types'
import { saveCovers } from './covers'

const sources: Source[] = JSON.parse(readFileSync('public/data/sources.json', 'utf8'))
const feeds = sources.filter((s) => ['news', 'podcast', 'youtube'].includes(s.kind) && !s.external)

/** Entries per podcast in the list opened from its channel. */
const WHOLE = 500

const results = await Promise.all(
  feeds.map(async (source) => {
    try {
      const res = await fetch(source.url, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'radio-tv-streaming' } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const all = parseFeed(await readText(res), source.id, source.kind === 'podcast' ? WHOLE : undefined)
      const items = all.slice(0, 30)
      if (!items.length) throw new Error('no items')
      return { source, items, all }
    } catch (error) {
      console.warn(`${source.id}: ${error instanceof Error ? error.message : error}`)
      return { source, items: [] as FeedItem[], all: [] as FeedItem[] }
    }
  }),
)

mkdirSync('public/data/feeds', { recursive: true })
mkdirSync('public/data/channels', { recursive: true })
for (const { source, all } of results) {
  if (source.kind === 'podcast' && all.length) writeFileSync(`public/data/channels/${source.id}.json`, JSON.stringify({ items: all }))
}
for (const edition of new Set(feeds.map((s) => s.edition))) {
  const items = results.filter((r) => r.source.edition === edition).flatMap((r) => r.items).sort(byDate)
  writeFileSync(`public/data/feeds/${edition}.json`, JSON.stringify({ generatedAt: new Date().toISOString(), items }))
  console.log(`${edition}: ${items.length} items`)
}
await saveCovers(sources).catch((error) => console.warn('covers:', error))
if (results.every((r) => !r.items.length)) process.exit(1)
