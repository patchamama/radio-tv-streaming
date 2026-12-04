import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { isSpotifyUri } from '../spotify-play'
import type { Track } from '../types'
import { download, removeDownload, savedUrls } from './downloads'

/** A single file can be kept; live streams, playlists of segments and web pages cannot. */
export const canDownload = (track: Track) =>
  !track.live && !track.page && !isSpotifyUri(track.url) && /^https?:\/\//i.test(track.url) && !track.url.split('?')[0].endsWith('.m3u8')

export interface Saved {
  track: Track
  at: number
}

interface SavedState {
  /** What is kept for listening without internet, by address. */
  items: Record<string, Saved>
  /** Addresses being saved right now; kept here so every card of one shows it. */
  saving: Record<string, boolean>
  save: (track: Track) => Promise<void>
  drop: (url: string) => Promise<void>
  /** Brings the list in step with what the browser really keeps. */
  check: () => Promise<void>
}

const nameOf = (url: string) => {
  const last = url.split('?')[0].split('/').pop() || url
  try {
    return decodeURIComponent(last)
  } catch {
    return last
  }
}

export const useSaved = create<SavedState>()(
  persist(
    (set) => ({
      items: {},
      saving: {},
      save: async (track) => {
        set((s) => ({ saving: { ...s.saving, [track.url]: true } }))
        try {
          await download(track.url)
          set((s) => ({ items: { ...s.items, [track.url]: { track, at: Date.now() } } }))
        } finally {
          set((s) => ({ saving: { ...s.saving, [track.url]: false } }))
        }
      },
      drop: async (url) => {
        await removeDownload(url)
        set((s) => ({ items: Object.fromEntries(Object.entries(s.items).filter(([key]) => key !== url)) }))
      },
      check: async () => {
        const kept = await savedUrls()
        if (!kept) return
        set((s) => ({
          items: Object.fromEntries(kept.map((url) => [url, s.items[url] ?? { track: { id: url, title: nameOf(url), url, live: false }, at: 0 }])),
        }))
      },
    }),
    { name: 'rg-saved', partialize: (s) => ({ items: s.items }) },
  ),
)
