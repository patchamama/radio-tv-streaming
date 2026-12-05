import { dataUrl } from '../catalog/useCatalog'
import type { FeedItem, Source } from '../types'
import { parseFeed } from './parse'
import { readText } from './read'

const MOST = 500

/** Everything a channel published: the full list of the aggregator; without it, the feed itself. */
export async function channelEntries(source: Source): Promise<FeedItem[]> {
  const published = await fetch(dataUrl(`channels/${encodeURIComponent(source.id)}.json`)).catch(() => null)
  // A development server answers unknown addresses with the app itself, so the content is checked too.
  const list = published?.ok ? ((await published.json().catch(() => null)) as { items?: FeedItem[] } | null) : null
  if (list?.items) return list.items
  if (!source.cors) throw new Error('No full list for this channel')
  const res = await fetch(source.url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return parseFeed(await readText(res), source.id, MOST)
}
