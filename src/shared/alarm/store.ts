import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { playerElement } from '../player/element'
import { usePlayer } from '../player/store'
import { spokenLanguage } from '../recording/language'
import { useRecordings } from '../recording/store'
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
  /** Set on a scheduled recording: for how long the track is saved with its transcript, instead of sounding. */
  minutes?: number
}

/** When the first alarm that is on will ring. */
export const soonest = (alarms: Alarm[]) => alarms.reduce<number | null>((first, a) => (a.enabled && a.next !== null && (first === null || a.next < first) ? a.next : first), null)

interface AlarmState {
  alarms: Alarm[]
  /** What the alarm now sounding plays. */
  ringing: Track | null
  /** Whether to ask the device to keep the screen on while waiting. */
  awake: boolean
  /** Whether night mode starts by itself for a waiting alarm while the phone is plugged in. */
  autoCharging: boolean
  /** Whether a low battery ends night mode. */
  saveBattery: boolean
  /** What was said when the battery ended night mode; null once read or plugged in. */
  drained: string | null
  /** Scheduled recordings that are due and about to begin. */
  starting: number
  /** An alarm, or a scheduled recording when told for how long. */
  add: (minutes?: number) => void
  change: (id: string, change: Partial<Pick<Alarm, 'time' | 'track' | 'enabled' | 'repeat' | 'minutes'>>) => void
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

/** Too little left of a scheduled recording to be worth beginning it. */
const SHORTEST = 60

/** Saves what was scheduled. Waking up late, only what is left of its time. */
async function record({ track, next, minutes }: Alarm, now: number) {
  const left = minutes! * 60 - Math.round((now - next!) / 1000)
  if (left < SHORTEST) return
  const language = await spokenLanguage(track!)
  useRecordings.getState().start(track!, language, left)
}

export const useAlarm = create<AlarmState>()(
  persist(
    (set, get) => ({
      alarms: [],
      ringing: null,
      awake: true,
      starting: 0,
      autoCharging: true,
      saveBattery: true,
      drained: null,
      // A recording kept for every day would fill the device unnoticed, so it is made once unless asked.
      add: (minutes) => set((s) => ({ alarms: [...s.alarms, { id: crypto.randomUUID(), time: '07:00', track: null, enabled: false, repeat: !minutes, next: null, ...(minutes && { minutes }) }] })),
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
        const recordings = due.filter((a) => a.minutes)
        const latest = due.filter((a) => !a.minutes && now - a.next! <= LATE).sort((a, b) => b.next! - a.next!)[0]
        set((s) => ({
          alarms: s.alarms.map((a) => (due.includes(a) ? { ...a, enabled: a.repeat, next: a.repeat ? nextTime(a.time, now) : null } : a)),
          ringing: latest?.track ?? s.ringing,
          starting: s.starting + recordings.length,
        }))
        for (const due of recordings) void record(due, now).finally(() => set((s) => ({ starting: s.starting - 1 })))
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
      partialize: (s) => ({ alarms: s.alarms, awake: s.awake, autoCharging: s.autoCharging, saveBattery: s.saveBattery }),
    },
  ),
)
