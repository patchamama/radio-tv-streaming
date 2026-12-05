import { withoutRepeats } from '../../shared/speech/repeats'
import { rememberSound } from '../../shared/speech/heard-sound'
import type { Chunk, Line } from '../../shared/speech/session'
import { shift } from '../../shared/speech/words'

/** Downloads the whole file into memory, reporting progress from 0 to 1 when the size is known. */
export async function downloadAudio(url: string, signal: AbortSignal, onProgress: (p: number) => void): Promise<Uint8Array<ArrayBuffer>> {
  const res = (await globalThis.caches?.match(url)) ?? (await fetch(url, { signal }))
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
  const total = Number(res.headers.get('content-length')) || 0
  const parts: Uint8Array[] = []
  let received = 0
  const reader = res.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    received += value.length
    if (total) onProgress(Math.min(1, received / total))
  }
  const out = new Uint8Array(received)
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

interface Options {
  duration: number
  recognize: (audio: Float32Array<ArrayBufferLike>) => Promise<Line[]>
  signal: AbortSignal
  onProgress: (p: number) => void
}

/** Transcribes a complete file as fast as the device allows, independently of playback. */
export async function transcribeAll(chunks: AsyncIterable<Chunk>, { duration, recognize, signal, onProgress }: Options): Promise<Line[]> {
  const lines: Line[] = []
  for await (const { audio, start, end } of chunks) {
    if (signal.aborted) break
    for (const part of await recognize(audio)) {
      const text = part.text.trim()
      if (!text) continue
      const line = shift({ ...part, text }, start)
      rememberSound(line, audio.subarray(Math.floor(part.start * 16_000), Math.ceil(part.end * 16_000)))
      lines.push(line)
    }
    if (duration > 0) onProgress(Math.min(1, end / duration))
  }
  return withoutRepeats(lines)
}
