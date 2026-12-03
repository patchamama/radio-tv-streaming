import type { Track } from './types'

/** A search hit or catalog entry from an external provider. */
export interface Result {
  id: string
  title: string
  subtitle?: string
  summary?: string
  link?: string
  date?: string
  plays?: number
  duration?: string
  episodes?: number
  subscribers?: number
  track?: Track
  feedUrl?: string
  archiveId?: string
  videoId?: string
  embedUrl?: string
  spotifyShow?: { id: string; account: string; market: string }
}
