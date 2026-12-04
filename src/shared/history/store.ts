import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { isNight } from '../alarm/night'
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
  /** Second where it was left; 0 when it ran to the end. */
  position?: number
}

const SAME_VISIT = 30 * 60_000
const LIMIT = 500

interface History {
  /** Newest first. */
  entries: Seen[]
  see: (seen: Omit<Seen, 'at'>) => void
  forget: (entry: Seen) => void
  /** Keeps where the newest line that matches was left. */
  mark: (match: (entry: Seen) => boolean, position: number) => void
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
          // What was left halfway keeps its position when it is chosen again.
          const position = s.entries.find((e) => e.track.id === seen.track.id)?.position
          return { entries: [{ position, ...seen, at }, ...s.entries.filter((e) => !again(e))].slice(0, LIMIT) }
        }),
      forget: (entry) => set((s) => ({ entries: s.entries.filter((e) => e !== entry) })),
      clear: () => set({ entries: [] }),
      mark: (match, position) =>
        set((s) => {
          const index = s.entries.findIndex(match)
          if (index < 0 || s.entries[index].position === position) return s
          return { entries: s.entries.with(index, { ...s.entries[index], position }) }
        }),
    }),
    { name: 'rg-history' },
  ),
)

/** How close to the end counts as finished. */
const ENDING = 15

/** Keeps where a YouTube video was left. */
export const markVideo = (videoId: string, time: number, duration: number) =>
  useHistory.getState().mark((e) => e.videoId === videoId, duration - time < ENDING ? 0 : Math.floor(time))

/** Notes what the player starts. A track restored from a previous visit counts once it is played. */
export const recordPlayback = () =>
  usePlayer.subscribe((now, before) => {
    if (now.track && !isNight(now.track.url) && now.autoplay && (now.track.url !== before.track?.url || !before.autoplay))
    {
      const { videoId, embed, ...track } = now.track
      useHistory.getState().see({ track, ...(videoId && { videoId }), ...(embed && { embed }) })
    }
    if (now.positions === before.positions) return
    for (const [id, position] of Object.entries(now.positions)) {
      if (before.positions[id] !== position) useHistory.getState().mark((e) => !e.videoId && !e.embed && e.track.id === id, position)
    }
  })
