import type { Chunk } from '../../shared/speech/session'

const RATE = 16_000
/** Minutes of sound kept to go back to: about 19 MB. */
const KEPT = 600
/** Distance from the newest moment that still plays without stalling. */
const EDGE = 3

/** Whether the stream itself still offers that moment. */
export function canSeek(el: HTMLMediaElement, time: number): boolean {
  for (let i = 0; i < el.seekable.length; i++) if (time >= el.seekable.start(i) && time <= el.seekable.end(i)) return true
  return false
}

/** Where "now" is in a stream that can be moved through; null when it cannot. */
export const liveEdge = (el: HTMLMediaElement) => (el.seekable.length ? el.seekable.end(el.seekable.length - 1) - EDGE : null)

/** Leaves out sound already passed on: after going back, the player is heard saying it again. */
export async function* fresh(chunks: AsyncIterable<Chunk>): AsyncGenerator<Chunk> {
  let newest = -Infinity
  for await (const chunk of chunks) {
    if (chunk.end <= chunk.start || chunk.start < newest - 1) continue
    newest = chunk.end
    yield chunk
  }
}

interface Piece {
  start: number
  samples: Int16Array
}

const toInt = (audio: Float32Array<ArrayBufferLike>) => Int16Array.from(audio, (v) => Math.max(-1, Math.min(1, v)) * 32767)

/**
 * Keeps the last minutes of the sound that passes by, for streams that offer no way back.
 * Times are those of the transcript lines.
 */
export function createRecorder(seconds = KEPT) {
  const pieces: Piece[] = []
  let length = 0
  return {
    add({ audio, start }: Chunk) {
      const samples = toInt(audio)
      pieces.push({ start, samples })
      length += samples.length
      while (length > seconds * RATE && pieces.length > 1) length -= pieces.shift()!.samples.length
    },
    /** Everything from `time` to the newest sound, or null when that moment is not kept. */
    from(time: number) {
      const first = pieces.findIndex((p) => time >= p.start && time < p.start + p.samples.length / RATE)
      if (first < 0) return null
      const part = pieces.slice(first)
      const samples = new Int16Array(part.reduce((sum, p) => sum + p.samples.length, 0))
      let at = 0
      for (const p of part) {
        samples.set(p.samples, at)
        at += p.samples.length
      }
      return {
        samples,
        /** The moment heard after `offset` seconds of these samples; pieces may have gaps between them. */
        timeAt(offset: number) {
          let left = offset
          for (const p of part) {
            const long = p.samples.length / RATE
            if (left < long) return p.start + left
            left -= long
          }
          return part.at(-1)!.start + part.at(-1)!.samples.length / RATE
        },
      }
    },
  }
}

export type Recorder = ReturnType<typeof createRecorder>

export function toWav(samples: Int16Array): Blob {
  const head = new DataView(new ArrayBuffer(44))
  const text = (at: number, value: string) => [...value].forEach((c, i) => head.setUint8(at + i, c.charCodeAt(0)))
  const bytes = samples.length * 2
  text(0, 'RIFF')
  head.setUint32(4, 36 + bytes, true)
  text(8, 'WAVEfmt ')
  head.setUint32(16, 16, true)
  head.setUint16(20, 1, true)
  head.setUint16(22, 1, true)
  head.setUint32(24, RATE, true)
  head.setUint32(28, RATE * 2, true)
  head.setUint16(32, 2, true)
  head.setUint16(34, 16, true)
  text(36, 'data')
  head.setUint32(40, bytes, true)
  return new Blob([head, samples.slice()], { type: 'audio/wav' })
}
