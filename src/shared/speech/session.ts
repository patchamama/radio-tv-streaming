export interface Chunk {
  audio: Float32Array<ArrayBufferLike>
  start: number
  end: number
  /** The sound as it was received, where it can be played again. */
  bytes?: ArrayBuffer
}

export interface Line {
  start: number
  end: number
  text: string
}

interface Options {
  recognize: (audio: Float32Array<ArrayBufferLike>) => Promise<string>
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
    const text = (await recognize(audio)).trim()
    if (signal.aborted) return
    if (text) onLine({ start, end, text })
    onUpTo?.(end)
  }
}
