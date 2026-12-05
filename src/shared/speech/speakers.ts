import type { Line, Word } from './session'

/** What the segmentation model hears: 0 is silence, 1 to 3 one voice, higher numbers several at once. */
export interface Segment {
  id: number
  start: number
  end: number
}

export interface Stretch {
  start: number
  end: number
}

export type Turn = Stretch & { speaker: number }

/** Below this a stretch says too little about its voice. */
const SHORTEST = 0.8
/** A voice not heard before is only believed after this long. */
const CERTAIN = 1.5
/** A pause this short does not part what one voice says. */
const BREATH = 0.5
/** Two sounds this alike are the same voice: the same speaker measures near 0.8, another near 0. */
const ALIKE = 0.4
const MOST = 8

export function stretches(segments: Segment[]): Stretch[] {
  const joined: Segment[] = []
  for (const s of segments) {
    if (s.id < 1 || s.id > 3) continue
    const last = joined.at(-1)
    if (last && last.id === s.id && s.start - last.end <= BREATH) last.end = s.end
    else joined.push({ ...s })
  }
  return joined.filter((s) => s.end - s.start >= SHORTEST).map(({ start, end }) => ({ start, end }))
}

const unit = (v: number[]) => {
  const length = Math.hypot(...v) || 1
  return v.map((x) => x / length)
}
const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0)

/** The voices met so far in one transcript, numbered in the order they appeared. */
export function createVoices() {
  const known: number[][] = []
  return {
    name(vector: number[], seconds: number): number | undefined {
      const voice = unit(vector)
      const scores = known.map((k) => dot(unit(k), voice))
      const best = scores.indexOf(Math.max(...scores))
      if (best >= 0 && (scores[best] >= ALIKE || known.length >= MOST)) {
        known[best] = known[best].map((x, i) => x + voice[i] * seconds)
        return best
      }
      if (seconds < CERTAIN) return undefined
      known.push(voice.map((x) => x * seconds))
      return known.length - 1
    },
  }
}

export type Voices = ReturnType<typeof createVoices>

export function labelWords(words: Word[], turns: Turn[]): Word[] {
  if (!turns.length) return words
  let last = turns[0].speaker
  return words.map((word) => {
    // Placed by how it begins: the end of a word is often drawn out over the pause after it.
    const middle = word.start + Math.min(word.end - word.start, 0.4) / 2
    last = turns.find((t) => middle >= t.start && middle <= t.end)?.speaker ?? last
    return { ...word, speaker: last }
  })
}

/** For each line, who spoke last before it; null while only one voice is heard, which needs no dialogue. */
export function voicesBefore(lines: Line[]): (number | undefined)[] | null {
  const heard = new Set<number>()
  let last: number | undefined
  const before = lines.map((line) => {
    const was = last
    for (const word of line.words ?? []) {
      if (word.speaker === undefined) continue
      heard.add(word.speaker)
      last = word.speaker
    }
    return was
  })
  return heard.size > 1 ? before : null
}
