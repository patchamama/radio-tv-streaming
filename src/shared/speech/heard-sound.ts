import type { Line } from './session'

/** Ten minutes of sound at 16 kHz: about 20 MB. */
const MOST = 10 * 60 * 16_000

interface Kept {
  start: number
  text: string
  samples: Int16Array
}

const kept: Kept[] = []
let total = 0

/** Keeps for a while the sound a line was written from, so that a word of it can be kept with it. */
export function rememberSound(line: Line, audio: Float32Array<ArrayBufferLike>) {
  const samples = Int16Array.from(audio, (v) => Math.max(-1, Math.min(1, v)) * 32767)
  kept.push({ start: line.start, text: line.text, samples })
  total += samples.length
  while (total > MOST && kept.length > 1) total -= kept.shift()!.samples.length
}

/** The sound of a line, also while only its first words are shown; null when it is no longer here. */
export function soundOf(line: Line): Float32Array<ArrayBuffer> | null {
  // Times can be moved on the way to the screen; the same words are the same sound.
  const found = kept.findLast((k) => k.start === line.start && k.text.startsWith(line.text)) ?? kept.findLast((k) => k.text === line.text)
  return found ? Float32Array.from(found.samples, (v) => v / 32767) : null
}
