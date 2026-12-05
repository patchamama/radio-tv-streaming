import { readText } from './read'
import { useQueries } from '@tanstack/react-query'
import { useEffect } from 'react'
import { cachePut } from '../cache/db'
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
        return parseFeed(await readText(res), s.id)
      },
    })),
  })
  const fetched = direct.flatMap((q) => q.data ?? [])
  const stamp = [...aggregates, ...direct].map((q) => q.dataUpdatedAt).join()
  useEffect(() => {
    const items = [...aggregated, ...fetched].map((i) => ({
      id: i.id, title: i.title, summary: i.summary, date: i.date, link: i.link, plays: i.views, videoId: i.videoId,
      track: i.audioUrl ? { id: i.id, title: i.title, url: i.audioUrl, live: false } : undefined,
    }))
    void cachePut(items).catch(() => {})
    // Re-run only when query data changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp])
  return {
    items: [...aggregated, ...fetched].sort(byDate),
    loading: !settled || direct.some((q) => q.isLoading),
  }
}
