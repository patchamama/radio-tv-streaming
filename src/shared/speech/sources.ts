import { parseFrames, segments } from './frames'
import type { Chunk } from './session'

const RATE = 16_000
const SECONDS = 10

export async function decode(data: ArrayBuffer): Promise<Float32Array> {
  const context = new OfflineAudioContext(1, 1, RATE)
  const buffer = await context.decodeAudioData(data)
  const mono = new Float32Array(buffer.length)
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const channel = buffer.getChannelData(c)
    for (let i = 0; i < mono.length; i++) mono[i] += channel[i] / buffer.numberOfChannels
  }
  return mono
}

async function* read(res: Response) {
  const reader = res.body!.getReader()
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return
      yield value
    }
  } finally {
    void reader.cancel().catch(() => {})
  }
}

/** Splits an already downloaded file into windows that fit the model (30 s). */
export async function* fileChunks(data: Uint8Array<ArrayBuffer>): AsyncGenerator<Chunk> {
  let yielded = false
  try {
    async function* whole() {
      yield data
    }
    for await (const s of segments(whole(), 29, 0)) {
      yielded = true
      yield { audio: await decode(s.bytes.buffer), start: s.start, end: s.end }
    }
  } catch (error) {
    // Containers such as M4A cannot be split by frames: decode them in one piece if they are small enough.
    if (yielded || data.length > 60_000_000) throw error
    const audio = await decode(data.slice().buffer)
    for (let at = 0; at < audio.length; at += 29 * RATE) {
      const part = audio.subarray(at, at + 29 * RATE).slice()
      yield { audio: part, start: at / RATE, end: (at + part.length) / RATE }
    }
  }
}

/** Duration of a downloaded MP3 or AAC file; 0 when it cannot be read from the frames. */
export function audioDuration(data: Uint8Array): number {
  return parseFrames(data).frames.reduce((sum, f) => sum + f.duration, 0)
}

/** Reads the audio over a second connection; needs a CORS-enabled MP3 or AAC source. */
export async function* streamChunks(url: string, from: number, signal: AbortSignal): AsyncGenerator<Chunk> {
  const res = (await globalThis.caches?.match(url)) ?? (await fetch(url, { signal }))
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
  let found = false
  for await (const s of segments(read(res), SECONDS, from)) {
    found = true
    // Decoding takes the buffer away: a copy is kept to be played.
    const bytes = s.bytes.slice().buffer
    yield { audio: await decode(s.bytes.buffer), bytes, start: s.start, end: s.end }
  }
  // Playlists (HLS) and unknown containers hold no frames: report it instead of ending silently.
  if (!found && !signal.aborted) throw new Error('No readable audio in this address')
}

/** Fallback for sources that cannot be read directly (HLS, no CORS): listen through the microphone. */
export async function* microphoneChunks(position: () => number | null, signal: AbortSignal): AsyncGenerator<Chunk> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const record = () =>
    new Promise<Blob>((resolve) => {
      const recorder = new MediaRecorder(stream)
      const parts: Blob[] = []
      const stop = () => recorder.state !== 'inactive' && recorder.stop()
      const timer = setTimeout(stop, SECONDS * 1000)
      signal.addEventListener('abort', stop, { once: true })
      recorder.ondataavailable = (e) => parts.push(e.data)
      recorder.onstop = () => {
        clearTimeout(timer)
        signal.removeEventListener('abort', stop)
        resolve(new Blob(parts, { type: recorder.mimeType }))
      }
      recorder.start()
    })
  try {
    let elapsed = 0
    while (!signal.aborted) {
      const start = position() ?? elapsed
      const blob = await record()
      if (signal.aborted) return
      elapsed += SECONDS
      yield { audio: await decode(await blob.arrayBuffer()), start, end: start + SECONDS }
    }
  } finally {
    stream.getTracks().forEach((t) => t.stop())
  }
}
