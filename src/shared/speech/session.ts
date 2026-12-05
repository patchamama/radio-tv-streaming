import { rememberSound } from './heard-sound'
import { byTurns } from './speakers'
export interface Chunk {
  audio: Float32Array<ArrayBufferLike>
  start: number
  end: number
  /** The sound as it was received, where it can be played again. */
  bytes?: ArrayBuffer
}

export interface Word {
  start: number
  end: number
  text: string
  /** Who says it, numbered by order of appearance, where voices were told apart. */
  speaker?: number
}

export interface Line {
  start: number
  end: number
  text: string
  /** The line in another language, when one was asked for. */
  translation?: string
  /** When each word is said, where the model tells. */
  words?: Word[]
}

/** What a model made of a piece of sound; the times of its words count from the start of the piece. */
export type Heard = string | { text: string; words?: Word[]; translation?: string; /** One for each voice, where several speak. */ translations?: (string | undefined)[] }

export const asHeard = (heard: Heard): Exclude<Heard, string> => (typeof heard === 'string' ? { text: heard } : heard)

interface Options {
  recognize: (audio: Float32Array<ArrayBufferLike>) => Promise<Heard>
  /** Playback position in seconds, or null for live input. */
  position: () => number | null
  signal: AbortSignal
  onLine: (line: Line) => void
  /** Called with how far the sound has been dealt with, silences included. */
  onUpTo?: (seconds: number) => void
}

const LEAD = 30
const isSilent = (audio: Float32Array<ArrayBufferLike>) => audio.every((v) => Math.abs(v) < 0.005)
const pause = () => new Promise((r) => setTimeout(r, 500))

export async function transcribe(chunks: AsyncIterable<Chunk>, { recognize, position, signal, onLine, onUpTo }: Options) {
  for await (const { audio, start, end } of chunks) {
    // Stay just ahead of playback instead of transcribing the whole file at once.
    while (!signal.aborted && start > (position() ?? Infinity) + LEAD) await pause()
    if (signal.aborted) return
    const at = position()
    if ((at !== null && end < at - LEAD) || isSilent(audio)) {
      onUpTo?.(end)
      continue
    }
    const heard = asHeard(await recognize(audio))
    if (signal.aborted) return
    const text = heard.text.trim()
    const within = (at: number) => Math.min(end, start + at)
    if (text) {
      const line = { start, end, text, ...(heard.translation && { translation: heard.translation }), ...(heard.words && { words: heard.words.map((w) => ({ ...w, start: within(w.start), end: within(w.end) })) }) }
      for (const part of byTurns(line, heard.translations)) {
        rememberSound(part, audio.subarray(Math.floor((part.start - start) * 16_000), Math.ceil((part.end - start) * 16_000)))
        onLine(part)
      }
    }
    onUpTo?.(end)
  }
}
