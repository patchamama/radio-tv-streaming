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

export interface Alarm {
  id: string
  /** HH:MM, local time. */
  time: string
  /** What sounds: a station or a song of the device. */
  track: Track | null
  enabled: boolean
  /** Whether it stays on for the following days after ringing. */
  repeat: boolean
  /** When it rings next, while enabled. */
  next: number | null
}

/** When the first alarm that is on will ring. */
export const soonest = (alarms: Alarm[]) => alarms.reduce<number | null>((first, a) => (a.enabled && a.next !== null && (first === null || a.next < first) ? a.next : first), null)

interface AlarmState {
  alarms: Alarm[]
  /** What the alarm now sounding plays. */
  ringing: Track | null
  /** Whether to ask the device to keep the screen on while waiting. */
  awake: boolean
  add: () => void
  change: (id: string, change: Partial<Pick<Alarm, 'time' | 'track' | 'enabled' | 'repeat'>>) => void
  remove: (id: string) => void
  tick: (now: number) => void
  dismiss: () => void
}

function sound(track: Track) {
  const player = usePlayer.getState()
  // A stream left paused for hours would resume with old sound, or not at all: reload it.
  const loaded = player.track?.url === track.url ? playerElement.current : null
  if (loaded) {
    loaded.load()
    void loaded.play()?.catch(() => {})
  }
  // From the beginning, wherever it was left.
  player.play({ ...track }, track.live ? undefined : 0)
}

export const useAlarm = create<AlarmState>()(
  persist(
    (set, get) => ({
      alarms: [],
      ringing: null,
      awake: true,
      add: () => set((s) => ({ alarms: [...s.alarms, { id: crypto.randomUUID(), time: '07:00', track: null, enabled: false, repeat: true, next: null }] })),
      change: (id, change) =>
        set((s) => ({
          alarms: s.alarms.map((a) => {
            if (a.id !== id) return a
            const merged = { ...a, ...change }
            const enabled = merged.enabled && !!merged.track && /^\d\d:\d\d$/.test(merged.time)
            // Choosing whether it stays does not move the moment already waited for.
            const moved = 'time' in change || 'enabled' in change || 'track' in change
            return { ...merged, enabled, next: !enabled ? null : moved ? nextTime(merged.time, Date.now()) : merged.next }
          }),
        })),
      remove: (id) => set((s) => ({ alarms: s.alarms.filter((a) => a.id !== id) })),
      tick: (now) => {
        const due = get().alarms.filter((a) => a.enabled && a.track && a.next !== null && now >= a.next)
        if (!due.length) return
        const latest = due.filter((a) => now - a.next! <= LATE).sort((a, b) => b.next! - a.next!)[0]
        set((s) => ({
          alarms: s.alarms.map((a) => (due.includes(a) ? { ...a, enabled: a.repeat, next: a.repeat ? nextTime(a.time, now) : null } : a)),
          ringing: latest?.track ?? s.ringing,
        }))
        if (latest) sound(latest.track!)
      },
      dismiss: () => set({ ringing: null }),
    }),
    {
      name: 'rg-alarm',
      version: 1,
      // There used to be a single alarm, which rang every day.
      migrate: (stored, version) => {
        if (version > 0) return stored as AlarmState
        const old = stored as { enabled: boolean; time: string; station: Track | null; next: number | null; awake: boolean }
        const alarms = old.station ? [{ id: 'first', time: old.time, track: old.station, enabled: old.enabled, repeat: true, next: old.next }] : []
        return { alarms, awake: old.awake } as AlarmState
      },
      partialize: (s) => ({ alarms: s.alarms, awake: s.awake }),
    },
  ),
)
