import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { playerElement } from '../player/element'
import { usePlayer } from '../player/store'
import type { Track } from '../types'

/** A phone that wakes up late still rings; hours later it would only be a surprise. */
const LATE = 10 * 60_000

/** The first moment after `from` at which the local clock shows `time` (HH:MM). */
export function nextTime(time: string, from: number): number {
  const [hours, minutes] = time.split(':').map(Number)
  const at = new Date(from)
  at.setHours(hours, minutes, 0, 0)
  if (at.getTime() <= from) at.setDate(at.getDate() + 1)
  return at.getTime()
}

interface AlarmState {
  enabled: boolean
  /** HH:MM, local time. */
  time: string
  station: Track | null
  /** When it rings next, while enabled. */
  next: number | null
  ringing: boolean
  /** Whether to ask the device to keep the screen on while waiting. */
  awake: boolean
  program: (change: Partial<Pick<AlarmState, 'enabled' | 'time' | 'station'>>) => void
  tick: (now: number) => void
  dismiss: () => void
}

export const useAlarm = create<AlarmState>()(
  persist(
    (set, get) => ({
      enabled: false,
      time: '07:00',
      station: null,
      next: null,
      ringing: false,
      awake: true,
      program: (change) =>
        set((s) => {
          const merged = { ...s, ...change }
          const enabled = merged.enabled && !!merged.station && /^\d\d:\d\d$/.test(merged.time)
          return { ...change, enabled, next: enabled ? nextTime(merged.time, Date.now()) : null }
        }),
      tick: (now) => {
        const { enabled, station, next, time } = get()
        if (!enabled || !station || next === null || now < next) return
        const due = now - next <= LATE
        set({ next: nextTime(time, now), ringing: due })
        if (!due) return
        const player = usePlayer.getState()
        // A stream left paused for hours would resume with old sound, or not at all: reload it.
        const loaded = player.track?.url === station.url ? playerElement.current : null
        if (loaded) {
          loaded.load()
          void loaded.play()?.catch(() => {})
        }
        player.play({ ...station })
      },
      dismiss: () => set({ ringing: false }),
    }),
    { name: 'rg-alarm', partialize: (s) => ({ enabled: s.enabled, time: s.time, station: s.station, next: s.next, awake: s.awake }) },
  ),
)
