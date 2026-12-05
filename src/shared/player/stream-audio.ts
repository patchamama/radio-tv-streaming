import { create } from 'zustand'
import type { Chunk } from '../speech/session'
import { decode } from '../speech/sources'

/** Seconds of sound written down in one go. */
const LONG = 10
/** Seconds of sound kept behind the newest one. */
const KEPT = 90
/** Longer holes than this are not the same stretch of sound. */
const GAP = 1
/** How long the first piece may take before giving this way up. */
const PATIENCE = 45_000

interface Segment {
  id: number | string
  start: number
  end: number
  init: Uint8Array
  parts: Uint8Array[]
}

const join = (parts: Uint8Array[]) => {
  const all = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0))
  let at = 0
  for (const part of parts) {
    all.set(part, at)
    at += part.length
  }
  return all.buffer
}

/**
 * The sound a player has loaded ahead of what it shows, with the times of that player. It can be
 * written down before it is heard, without loading anything a second time.
 */
export function createAudioFeed(read: (data: ArrayBuffer) => Promise<Float32Array> = (data) => decode(data)) {
  let header = new Uint8Array()
  let segments: Segment[] = []
  const listeners = new Set<() => void>()
  /** The next stretch after `from` that is long enough, or that a hole has closed. */
  const stretch = (from: number) => {
    const taken: Segment[] = []
    for (const segment of segments) {
      if (segment.end <= from + 0.1) continue
      const last = taken.at(-1)
      if (last && (segment.start - last.end > GAP || segment.init !== last.init)) return taken
      taken.push(segment)
      if (segment.end - taken[0].start >= LONG) return taken
    }
    return null
  }
  return {
    init(data: Uint8Array) {
      header = data.slice()
    },
    append(id: number | string, start: number, duration: number, data: Uint8Array) {
      const last = segments.at(-1)
      if (last?.id === id && last.start === start) last.parts.push(data.slice())
      else {
        const added = { id, start, end: start + duration, init: header, parts: [data.slice()] }
        segments = [...segments.filter((s) => s.end > start - KEPT && s.start !== start), added].sort((a, b) => a.start - b.start)
      }
      listeners.forEach((tell) => tell())
    },
    async *chunks(from: number, signal: AbortSignal): AsyncGenerator<Chunk> {
      let done = from
      let first = true
      while (!signal.aborted) {
        const taken = stretch(done)
        if (!taken) {
          let timer: ReturnType<typeof setTimeout> | undefined
          let wake = () => {}
          const came = await new Promise<boolean>((resolve) => {
            wake = () => resolve(true)
            listeners.add(wake)
            signal.addEventListener('abort', wake, { once: true })
            if (first) timer = setTimeout(() => resolve(false), PATIENCE)
          })
          clearTimeout(timer)
          listeners.delete(wake)
          signal.removeEventListener('abort', wake)
          if (!came) throw new Error('The player hands out no sound')
          // What arrives in parts is complete once all that is waiting has been taken in.
          await Promise.resolve()
          continue
        }
        const start = taken[0].start
        const end = taken.at(-1)!.end
        const audio = await read(join([taken[0].init, ...taken.flatMap((s) => s.parts)]))
        if (signal.aborted) return
        done = end
        first = false
        yield { audio, start, end }
      }
    },
  }
}

export type AudioFeed = ReturnType<typeof createAudioFeed>

/** The sound of the picture on screen, where its player hands it out. */
export const useStreamAudio = create<{ feed: AudioFeed | null }>(() => ({ feed: null }))
