import type { Entry } from './store'

export type Direction = 'forward' | 'reverse' | 'both'

export const RATE = 24_000

export interface Pieces {
  /** The word in its own language: taken from the sound heard, or spoken. */
  word: (entry: Entry) => Promise<Float32Array | null>
  /** The meaning, spoken in the language of the translation. */
  meaning: (entry: Entry) => Promise<Float32Array | null>
  /** The beep before what is answered; none is an empty sound. */
  beep: Float32Array
}

export interface Settings {
  direction: Direction
  /** Seconds of wait between what is asked and the beep that goes before the answer. */
  gap: number
  /** Seconds between one word and the next. */
  between?: number
  rate?: number
}

/** The order of what is said for each word: the word, the wait, a beep and the meaning; or the meaning first, in the other direction. */
export const passes = (direction: Direction): ('forward' | 'reverse')[] => (direction === 'both' ? ['forward', 'reverse'] : [direction])

/**
 * One sound with every word and its meaning, to study by ear. Words go first one way and, for both directions, again the other way at the end.
 * A word without a meaning is left out. `progress` is told how far it has got (0 to 1) after each piece.
 */
export async function assemble(entries: Entry[], settings: Settings, pieces: Pieces, progress: (done: number) => void = () => {}, signal?: AbortSignal): Promise<Float32Array> {
  const rate = settings.rate ?? RATE
  const quiet = (seconds: number) => new Float32Array(Math.round(Math.max(0, seconds) * rate))
  const gap = quiet(settings.gap)
  const between = quiet(settings.between ?? 1)
  const ready = entries.filter((e) => !e.deleted && e.translation)
  const order = passes(settings.direction)
  const total = Math.max(1, ready.length * order.length)
  const out: Float32Array[] = []
  let done = 0
  for (const way of order) {
    for (const entry of ready) {
      if (signal?.aborted) throw new DOMException('Stopped', 'AbortError')
      const word = await pieces.word(entry)
      const meaning = await pieces.meaning(entry)
      if (word && meaning) out.push(...(way === 'forward' ? [word, gap, pieces.beep, meaning, between] : [meaning, gap, pieces.beep, word, between]))
      progress(++done / total)
    }
  }
  const sound = new Float32Array(out.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of out) {
    sound.set(p, at)
    at += p.length
  }
  return sound
}

/** A sound read into one channel at a rate: the piece between two seconds of it, or all of it. */
export async function decodeMono(blob: Blob, rate = RATE, from = 0, to = Infinity): Promise<Float32Array> {
  const context = new AudioContext({ sampleRate: rate })
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer())
    const mono = new Float32Array(decoded.length)
    for (let c = 0; c < decoded.numberOfChannels; c++) decoded.getChannelData(c).forEach((v, i) => (mono[i] += v / decoded.numberOfChannels))
    return mono.slice(Math.max(0, Math.round(from * decoded.sampleRate)), Math.min(mono.length, Math.round(to * decoded.sampleRate)))
  } finally {
    void context.close().catch(() => {})
  }
}
