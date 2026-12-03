import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Track } from '../types'

interface PlayerState {
  track: Track | null
  positions: Record<string, number>
  rate: number
  seekTo: number | null
  /** False for a track restored from a previous visit: it waits for the listener. */
  autoplay: boolean
  time: number
  play: (track: Track, at?: number) => void
  stop: () => void
  setRate: (rate: number) => void
  setTime: (time: number) => void
  savePosition: (track: Track, seconds: number) => void
}

export const usePlayer = create<PlayerState>()(
  persist(
    (set) => ({
      track: null,
      positions: {},
      rate: 1,
      seekTo: null,
      autoplay: false,
      time: 0,
      play: (track, at) =>
        set((s) => ({ track: s.track?.url === track.url ? s.track : track, seekTo: at ?? null, time: at ?? 0, autoplay: true })),
      stop: () => set({ track: null }),
      setRate: (rate) => set({ rate }),
      setTime: (time) => set({ time }),
      savePosition: (track, seconds) => {
        if (!track.live) set((s) => ({ positions: { ...s.positions, [track.id]: seconds } }))
      },
    }),
    { name: 'rg-player', partialize: (s) => ({ track: s.track, positions: s.positions, rate: s.rate }) },
  ),
)
