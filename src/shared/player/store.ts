import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { isNight } from '../alarm/night'
import { isFramed } from './framed'
import type { Track } from '../types'

interface PlayerState {
  track: Track | null
  positions: Record<string, number>
  rate: number
  seekTo: number | null
  /** False for a track restored from a previous visit: it waits for the listener. */
  autoplay: boolean
  time: number
  /** True while something is actually sounding. */
  sounding: boolean
  /** Page on which the track was chosen. */
  origin: string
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
      sounding: false,
      origin: '',
      play: (track, at) =>
        set((s) => {
          const same = s.track?.url === track.url
          const address = typeof window === 'undefined' ? null : window.location
          // A shared link opens without a page of the menu.
          const page = !address ? '' : address.hash.slice(1).split('/')[0] || (address.search.includes('share=1') ? 'shared' : 'radio')
          return { track: same ? s.track : track, seekTo: at ?? null, time: at ?? 0, autoplay: true, sounding: same && s.sounding, origin: same ? s.origin : page }
        }),
      stop: () => set({ track: null, sounding: false }),
      setRate: (rate) => set({ rate }),
      setTime: (time) => set({ time }),
      savePosition: (track, seconds) => {
        if (!track.live) set((s) => ({ positions: { ...s.positions, [track.id]: seconds } }))
      },
    }),
    { name: 'rg-player', // The silence of night mode means nothing on a later visit, and a framed player would start on its own.
      partialize: (s) => ({ track: isNight(s.track?.url) || isFramed(s.track) ? null : s.track, positions: s.positions, rate: s.rate, origin: s.origin }) },
  ),
)
