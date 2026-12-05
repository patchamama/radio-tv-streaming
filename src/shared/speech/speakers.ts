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
  /** The model heard another voice beside this one in the same piece of sound. */
  apart?: boolean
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
  const long = joined.filter((s) => s.end - s.start >= SHORTEST)
  return long.map(({ id, start, end }) => ({ start, end, apart: long.some((o) => o.id !== id) }))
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
    name(vector: number[], seconds: number, apart = false): number | undefined {
      const voice = unit(vector)
      const scores = known.map((k) => dot(unit(k), voice))
      const best = scores.indexOf(Math.max(...scores))
      if (best >= 0 && (scores[best] >= ALIKE || known.length >= MOST)) {
        known[best] = known[best].map((x, i) => x + voice[i] * seconds)
        return best
      }
      if (seconds < (apart ? SHORTEST : CERTAIN)) return undefined
      known.push(voice.map((x) => x * seconds))
      return known.length - 1
    },
  }
}

export type Voices = ReturnType<typeof createVoices>

const ends = (word?: Word) => /[.!?…]["»“”]?$/.test(word?.text ?? '')

/** How far off the moment of a change may be found. */
const ROUGH = 1.2
const REACH = 4

/** The times of words are rough: a change found close to the end of a sentence belongs there. */
function toSentences(words: Word[]) {
  const out = words.map((w) => ({ ...w }))
  for (let i = 1; i < out.length; i++) {
    const was = out[i - 1].speaker
    const now = out[i].speaker
    if (was === now || ends(out[i - 1])) continue
    // Found late: the sentence ended a few words back, and those after it are the new voice already.
    let back = 0
    for (let n = 1; n <= REACH && i - n > 0 && out[i - n].speaker === was && out[i].start - out[i - n].start <= ROUGH; n++) {
      if (ends(out[i - n - 1])) {
        back = n
        break
      }
    }
    // Found early: the sentence of the voice before ends a few words further on.
    let on = 0
    for (let n = 0; n < REACH && out[i + n]?.speaker === now && out[i + n].start - out[i].start <= ROUGH; n++) {
      if (ends(out[i + n])) {
        if (out[i + n + 1]?.speaker === now) on = n + 1
        break
      }
    }
    if (on && (!back || on < back)) {
      for (let n = 0; n < on; n++) out[i + n].speaker = was
      i += on
    } else for (let n = 1; n <= back; n++) out[i - n].speaker = now
  }
  return out
}

export function labelWords(words: Word[], turns: Turn[]): Word[] {
  if (!turns.length) return words
  let last = turns[0].speaker
  return toSentences(words.map((word) => {
    // Placed by how it begins: the end of a word is often drawn out over the pause after it.
    const middle = word.start + Math.min(word.end - word.start, 0.4) / 2
    last = turns.find((t) => middle >= t.start && middle <= t.end)?.speaker ?? last
    return { ...word, speaker: last }
  }))
}

/** The words of a line, parted wherever the voice changes. */
export function turnsOf(words: Word[]): Word[][] {
  const turns: Word[][] = []
  let last: number | undefined
  for (const word of words) {
    if (!turns.length || (word.speaker !== undefined && last !== undefined && word.speaker !== last)) turns.push([])
    turns[turns.length - 1].push(word)
    last = word.speaker ?? last
  }
  return turns
}

/** One paragraph for each voice that speaks within a line, each with its own time. */
export function byTurns(line: Line, translations?: (string | undefined)[]): Line[] {
  const turns = turnsOf(line.words ?? [])
  if (turns.length < 2) return [line]
  return turns.map((words, i) => {
    const translation = translations?.[i]
    return {
      start: i ? words[0].start : line.start,
      end: i < turns.length - 1 ? words[words.length - 1].end : line.end,
      text: words.map((w) => w.text).join(' '),
      words,
      ...(translation && { translation }),
    }
  })
}

/** For each line, who spoke last before it, and the voices in the order they are first heard; null while only one is, which needs no dialogue. */
export function voicesBefore(lines: Line[]): { before: (number | undefined)[]; order: number[] } | null {
  const order: number[] = []
  let last: number | undefined
  const before = lines.map((line) => {
    const was = last
    for (const word of line.words ?? []) {
      if (word.speaker === undefined) continue
      if (!order.includes(word.speaker)) order.push(word.speaker)
      last = word.speaker
    }
    return was
  })
  return order.length > 1 ? { before, order } : null
}
