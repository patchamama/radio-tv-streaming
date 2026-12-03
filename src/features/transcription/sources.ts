import { segments } from './frames'
import type { Chunk } from './session'

const RATE = 16_000
const SECONDS = 10

async function decode(data: ArrayBuffer): Promise<Float32Array> {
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

/** Reads the audio over a second connection; needs a CORS-enabled MP3 or AAC source. */
export async function* streamChunks(url: string, from: number, signal: AbortSignal): AsyncGenerator<Chunk> {
  const res = (await globalThis.caches?.match(url)) ?? (await fetch(url, { signal }))
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
  for await (const s of segments(read(res), SECONDS, from)) {
    yield { audio: await decode(s.bytes.buffer), start: s.start, end: s.end }
  }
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
