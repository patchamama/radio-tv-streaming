import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { byDate, parseFeed } from '../src/shared/feeds/parse'
import type { FeedItem, Source } from '../src/shared/types'

const sources: Source[] = JSON.parse(readFileSync('public/data/sources.json', 'utf8'))
const feeds = sources.filter((s) => ['news', 'podcast', 'youtube'].includes(s.kind) && !s.external)

const results = await Promise.all(
  feeds.map(async (source) => {
    try {
      const res = await fetch(source.url, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'radio-tv-streaming' } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const items = parseFeed(await res.text(), source.id)
      if (!items.length) throw new Error('no items')
      return { source, items }
    } catch (error) {
      console.warn(`${source.id}: ${error instanceof Error ? error.message : error}`)
      return { source, items: [] as FeedItem[] }
    }
  }),
)

mkdirSync('public/data/feeds', { recursive: true })
for (const edition of new Set(feeds.map((s) => s.edition))) {
  const items = results.filter((r) => r.source.edition === edition).flatMap((r) => r.items).sort(byDate)
  writeFileSync(`public/data/feeds/${edition}.json`, JSON.stringify({ generatedAt: new Date().toISOString(), items }))
  console.log(`${edition}: ${items.length} items`)
}
if (results.every((r) => !r.items.length)) process.exit(1)
