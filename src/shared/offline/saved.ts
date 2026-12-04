import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { isNight } from '../alarm/night'
import { isLocalMusic } from '../music/local'
import { isRecording } from '../recording/files'
import { usePlayer } from '../player/store'
import { isSpotifyUri } from '../spotify-play'
import type { Track } from '../types'
import { download, removeDownload, savedUrls } from './downloads'
import { useOnline } from './online'

/** A single file can be kept; live streams, playlists of segments and web pages cannot. */
export const canDownload = (track: Track) =>
  !track.live && !track.page && !isSpotifyUri(track.url) && !isLocalMusic(track.url) && !isRecording(track.url) && !isNight(track.url) && /^https?:\/\//i.test(track.url) && !track.url.split('?')[0].endsWith('.m3u8')

/** Automatic copies kept; older ones make room. Pinned ones are never removed. */
export const KEEP = 10
const AUTO_LIMIT = 300 * 1024 * 1024
/** Listening this long counts as playing it, not just passing by. */
const AFTER = 5000

export interface Saved {
  track: Track
  at: number
  /** False for a copy made because it was played; absent in older records, which were chosen by hand. */
  pinned?: boolean
}

export const isPinned = (saved: Saved) => saved.pinned !== false

interface SavedState {
  /** What is kept for listening without internet, by address. */
  items: Record<string, Saved>
  /** Addresses being saved right now; kept here so every card of one shows it. */
  saving: Record<string, boolean>
  /** Whether what is played is kept without asking. */
  auto: boolean
  /** Keeps a file chosen by hand. */
  save: (track: Track) => Promise<void>
  /** Keeps a copy of what is being played. */
  remember: (track: Track) => Promise<void>
  pin: (url: string) => void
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
    (set, get) => {
      const fetchCopy = async (track: Track, pinned: boolean) => {
        set((s) => ({ saving: { ...s.saving, [track.url]: true } }))
        try {
          await download(track.url, pinned ? undefined : AUTO_LIMIT)
          set((s) => ({ items: { ...s.items, [track.url]: { track, at: Date.now(), pinned: pinned || s.items[track.url]?.pinned === true } } }))
        } finally {
          set((s) => ({ saving: { ...s.saving, [track.url]: false } }))
        }
      }
      return {
        items: {},
        saving: {},
        auto: true,
        save: (track) => fetchCopy(track, true),
        remember: async (track) => {
          if (!canDownload(track) || get().saving[track.url]) return
          const known = get().items[track.url]
          if (known) {
            set((s) => ({ items: { ...s.items, [track.url]: { ...known, at: Date.now() } } }))
            return
          }
          await fetchCopy(track, false)
          const old = Object.values(get().items).filter((i) => !isPinned(i)).sort((a, b) => b.at - a.at).slice(KEEP)
          for (const i of old) await get().drop(i.track.url)
        },
        pin: (url) => set((s) => (s.items[url] ? { items: { ...s.items, [url]: { ...s.items[url], pinned: true } } } : s)),
        drop: async (url) => {
          await removeDownload(url)
          set((s) => ({ items: Object.fromEntries(Object.entries(s.items).filter(([key]) => key !== url)) }))
        },
        check: async () => {
          const kept = await savedUrls()
          if (!kept) return
          set((s) => ({
            items: Object.fromEntries(kept.filter((url) => s.items[url] || !s.saving[url]).map((url) => [url, s.items[url] ?? { track: { id: url, title: nameOf(url), url, live: false }, at: 0, pinned: true }])),
          }))
        },
      }
    },
    { name: 'rg-saved', partialize: (s) => ({ items: s.items, auto: s.auto }) },
  ),
)

/** Keeps a copy of whatever stays playing for a few seconds. */
export function watchAutoSave(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let current = ''
  const follow = () => {
    const { track, autoplay } = usePlayer.getState()
    const url = track && autoplay ? track.url : ''
    if (url === current) return
    current = url
    clearTimeout(timer)
    if (!url) return
    timer = setTimeout(() => {
      const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
      if (!useSaved.getState().auto || !useOnline.getState().online || saver) return
      // Servers that forbid copying, or a full disk, are not worth interrupting the listener for.
      void useSaved.getState().remember(track!).catch(() => {})
    }, AFTER)
  }
  follow()
  const unsubscribe = usePlayer.subscribe(follow)
  return () => {
    clearTimeout(timer)
    unsubscribe()
  }
}
