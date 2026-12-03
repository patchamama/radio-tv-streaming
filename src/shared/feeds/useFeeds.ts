import { useQueries } from '@tanstack/react-query'
import { dataUrl, fetchJson } from '../catalog/useCatalog'
import type { FeedItem, Source } from '../types'
import { byDate, parseFeed } from './parse'

interface Aggregate {
  generatedAt: string
  items: FeedItem[]
}

/** Aggregated data first; sources missing from it are fetched directly when they allow CORS. */
export function useFeeds(sources: Source[]) {
  const editions = [...new Set(sources.map((s) => s.edition))]
  const aggregates = useQueries({
    queries: editions.map((edition) => ({
      queryKey: ['feeds', edition],
      queryFn: () => fetchJson<Aggregate>(dataUrl(`feeds/${edition}.json`)),
      retry: false,
    })),
  })
  const wanted = new Set(sources.map((s) => s.id))
  const aggregated = aggregates.flatMap((q) => q.data?.items ?? []).filter((i) => wanted.has(i.sourceId))
  const covered = new Set(aggregated.map((i) => i.sourceId))
  const settled = aggregates.every((q) => !q.isLoading)
  const direct = useQueries({
    queries: sources.filter((s) => settled && s.cors && !covered.has(s.id)).map((s) => ({
      queryKey: ['feed', s.url],
      queryFn: async () => {
        const res = await fetch(s.url)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return parseFeed(await res.text(), s.id)
      },
    })),
  })
  return {
    items: [...aggregated, ...direct.flatMap((q) => q.data ?? [])].sort(byDate),
    loading: !settled || direct.some((q) => q.isLoading),
  }
}
