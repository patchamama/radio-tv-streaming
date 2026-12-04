import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { usePlayer } from '../player/store'
import type { Track } from '../types'

/** Something that was watched or listened to. */
export interface Seen {
  at: number
  track: Track
  /** A YouTube video, playable again in the app. */
  videoId?: string
  /** The address of the player of a media library. */
  embed?: string
}

const SAME_VISIT = 30 * 60_000
const LIMIT = 500

interface History {
  /** Newest first. */
  entries: Seen[]
  see: (seen: Omit<Seen, 'at'>) => void
  forget: (entry: Seen) => void
  clear: () => void
}

export const useHistory = create<History>()(
  persist(
    (set) => ({
      entries: [],
      see: (seen) =>
        set((s) => {
          const at = Date.now()
          const again = (e: Seen) => e.track.id === seen.track.id && at - e.at < SAME_VISIT
          return { entries: [{ ...seen, at }, ...s.entries.filter((e) => !again(e))].slice(0, LIMIT) }
        }),
      forget: (entry) => set((s) => ({ entries: s.entries.filter((e) => e !== entry) })),
      clear: () => set({ entries: [] }),
    }),
    { name: 'rg-history' },
  ),
)

/** Notes what the player starts. A track restored from a previous visit counts once it is played. */
export const recordPlayback = () =>
  usePlayer.subscribe((now, before) => {
    if (now.track && now.autoplay && (now.track.url !== before.track?.url || !before.autoplay))
      useHistory.getState().see({ track: now.track })
  })
