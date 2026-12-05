import { withoutRepeats } from '../speech/repeats'
import { shift } from '../speech/words'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { usePrefs } from '../i18n/prefs'
import { MODELS } from '../models'
import { createEngine, modelKept } from '../speech/engine'
import { byTurns, createVoices, type Voices } from '../speech/speakers'
import type { Line } from '../speech/session'
import { fileChunks } from '../speech/sources'
import type { Track } from '../types'
import { capture } from './capture'
import { getLines, getPiece, putLines, putPiece, RECORDING_ADDRESS, removeFiles } from './files'
import { keepAwake } from './wake'

/** A broadcast is saved for at most this long, unless chosen otherwise in the settings. */
export const LIVE_LIMIT = 3600
/** The lengths offered there, in minutes. */
export const RECORD_MINUTES = [15, 30, 60, 120, 180, 240]
export const lengthText = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${minutes / 60} h`)
/** A broadcast still being saved can be played once this much of it is kept. */
export const PLAYABLE = 180

export interface Recording {
  id: string
  track: Track
  at: number
  /** Language spoken, for the speech model. */
  language: string
  seconds: number
  /** Where each kept part begins. */
  starts: number[]
  type: string
  /** The sound: being saved, complete, or interrupted when the app was closed. */
  capture: 'on' | 'done' | 'cut'
  /** The text: being written, complete, interrupted or impossible on this device. */
  text: 'on' | 'done' | 'paused' | 'failed'
  /** Parts already written down. */
  written: number
  /** Seconds after which a broadcast stops being saved; absent in older recordings. */
  limit?: number
}

export const isPlayable = (r: Recording) => r.starts.length > 0 && (r.capture !== 'on' || r.seconds >= PLAYABLE)

/** Whether something is still being saved or written down. */
export const isBusy = (s: { items: Record<string, Recording> }) => Object.values(s.items).some((r) => r.capture === 'on' || r.text === 'on')

export const recordingTrack = (r: Recording): Track => ({
  id: r.id,
  title: r.track.title,
  subtitle: r.track.subtitle,
  url: `${RECORDING_ADDRESS}${r.id}`,
  live: false,
  logo: r.track.logo,
})

interface State {
  items: Record<string, Recording>
  /** Text of the recordings, read from storage when needed. */
  lines: Record<string, Line[]>
  /** Addresses whose last attempt could not be saved. */
  failed: Record<string, boolean>
  /** While the speech model gets ready: how far, and whether it is being downloaded. */
  model: { percent: number; download: boolean } | null
  start: (track: Track, language: string, limit?: number) => string
  stop: (id: string) => void
  /** Writes what is left of an interrupted transcript. */
  resume: (id: string) => void
  remove: (id: string) => Promise<void>
  load: (id: string) => Promise<void>
}

const running = new Map<string, AbortController>()
let writing = false

export const useRecordings = create<State>()(
  persist(
    (set, get) => {
      const change = (id: string, patch: Partial<Recording>) =>
        set((s) => (s.items[id] ? { items: { ...s.items, [id]: { ...s.items[id], ...patch } } } : s))

      const forget = async (id: string) => {
        set((s) => ({
          items: Object.fromEntries(Object.entries(s.items).filter(([key]) => key !== id)),
          lines: Object.fromEntries(Object.entries(s.lines).filter(([key]) => key !== id)),
        }))
        await removeFiles(id).catch(() => {})
      }

      const save = async (id: string, abort: AbortController, limit: number) => {
        const { track } = get().items[id]
        const awake = keepAwake()
        try {
          for await (const part of capture(track, abort.signal)) {
            if (abort.signal.aborted) break
            const n = get().items[id].starts.length
            await putPiece(id, n, part.bytes)
            const now = get().items[id]
            if (!now) return void removeFiles(id)
            change(id, { starts: [...now.starts, part.start], seconds: part.end, type: part.type })
            void write()
            if (track.live && part.end >= limit) break
          }
          void navigator.storage?.persist?.()
        } catch (error) {
          if (!abort.signal.aborted) console.warn('Recording failed:', error)
        } finally {
          abort.abort()
          running.delete(id)
          awake()
          const kept = get().items[id]
          if (kept && !kept.starts.length) {
            set((s) => ({ failed: { ...s.failed, [track.url]: true } }))
            await forget(id)
          } else change(id, { capture: 'done' })
          void write()
        }
      }

      /** The voices met in each recording, so that its parts number them alike. */
      const met = new Map<string, Voices>()
      const voicesOf = (id: string) => met.get(id) ?? met.set(id, createVoices()).get(id)!

      /** One model at a time writes down every recording, as fast as the device allows. */
      const write = async () => {
        if (writing) return
        writing = true
        let engine: ReturnType<typeof createEngine> | null = null
        try {
          for (;;) {
            const open = Object.values(get().items).filter((r) => r.text === 'on')
            for (const r of open) if (r.capture !== 'on' && r.written >= r.starts.length) change(r.id, { text: 'done' })
            const next = open.find((r) => r.written < r.starts.length)
            if (!next) break
            if (!engine) {
              engine = createEngine()
              const { repo } = MODELS[usePrefs.getState().model]
              const download = !(await modelKept(repo))
              set({ model: { percent: 0, download } })
              await engine.load(repo, (percent) => set({ model: { percent, download } }))
              set({ model: null })
            }
            const before = get().lines[next.id] ?? (await getLines(next.id))
            const from = next.starts[next.written]
            const added: Line[] = []
            let end = 0
            for await (const chunk of fileChunks(await getPiece(next.id, next.written))) {
              end = chunk.end
              if (chunk.audio.every((v) => Math.abs(v) < 0.005)) continue
              for (const l of await engine.recognizeTimed(chunk.audio, next.language, voicesOf(next.id))) {
                const text = l.text.trim()
                if (text) added.push(shift({ ...l, text }, from + chunk.start))
              }
            }
            const now = get().items[next.id]
            if (!now || now.text !== 'on') continue
            const all = withoutRepeats([...before, ...added])
            await putLines(next.id, all)
            set((s) => ({ lines: { ...s.lines, [next.id]: all } }))
            change(next.id, { written: now.written + 1, seconds: Math.max(now.seconds, from + end) })
          }
        } catch (error) {
          console.warn('Transcription of a recording failed:', error)
          for (const r of Object.values(get().items)) if (r.text === 'on') change(r.id, { text: 'failed' })
        } finally {
          engine?.close()
          writing = false
          set({ model: null })
        }
        if (Object.values(get().items).some((r) => r.text === 'on' && r.written < r.starts.length)) void write()
      }

      return {
        items: {},
        lines: {},
        failed: {},
        model: null,
        start: (track, language, limit = usePrefs.getState().recordMinutes * 60) => {
          const going = Object.values(get().items).find((r) => r.capture === 'on' && r.track.url === track.url)
          if (going) return going.id
          const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
          const abort = new AbortController()
          running.set(id, abort)
          set((s) => ({
            items: { ...s.items, [id]: { id, track, at: Date.now(), language, seconds: 0, starts: [], type: 'audio/mpeg', capture: 'on', text: 'on', written: 0, limit } },
            failed: { ...s.failed, [track.url]: false },
          }))
          void save(id, abort, limit)
          return id
        },
        stop: (id) => running.get(id)?.abort(),
        resume: (id) => {
          change(id, { text: 'on' })
          void write()
        },
        remove: async (id) => {
          running.get(id)?.abort()
          await forget(id)
        },
        load: async (id) => {
          if (get().lines[id]) return
          // Text written before voices parted their paragraphs is parted now.
          const lines = withoutRepeats((await getLines(id).catch(() => [])).flatMap((line) => byTurns(line)))
          set((s) => (s.lines[id] ? s : { lines: { ...s.lines, [id]: lines } }))
        },
      }
    },
    {
      name: 'rg-recordings',
      partialize: (s) => ({ items: s.items }),
      // Whatever was going on when the app closed was interrupted.
      merge: (stored, current) => ({
        ...current,
        items: Object.fromEntries(
          Object.entries((stored as Partial<State> | undefined)?.items ?? {}).map(([id, r]) => [
            id,
            { ...r, capture: r.capture === 'on' ? 'cut' : r.capture, text: r.text === 'on' ? 'paused' : r.text } as Recording,
          ]),
        ),
      }),
    },
  ),
)
