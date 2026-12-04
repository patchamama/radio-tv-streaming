import type { Line } from './session'
import type { Reply, Request } from './worker'

/** iPads present themselves as Macs with a touch screen. */
const isAppleMobile = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

async function hasGpu() {
  // On iPhone and iPad the memory the model takes on the graphics processor makes Safari reload the page.
  if (isAppleMobile()) return false
  const gpu = (navigator as { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu
  return !!(await gpu?.requestAdapter().catch(() => null))
}

export function createEngine() {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  const waiting = new Map<number, { resolve: (v: string) => void; reject: (e: Error) => void }>()
  let next = 0
  let progress: (percent: number) => void = () => {}
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    if (data.type === 'progress') return progress(data.percent)
    const entry = waiting.get(data.id)
    waiting.delete(data.id)
    if (data.type === 'done') entry?.resolve(data.value)
    else entry?.reject(new Error(data.message))
  }
  worker.onerror = (e) => {
    for (const entry of waiting.values()) entry.reject(new Error(e.message || 'Worker failed'))
    waiting.clear()
  }
  const send = (message: (id: number) => Request, transfer: Transferable[] = []) =>
    new Promise<string>((resolve, reject) => {
      const id = ++next
      waiting.set(id, { resolve, reject })
      worker.postMessage(message(id), transfer)
    })
  return {
    async load(repo: string, onProgress: (percent: number) => void) {
      progress = onProgress
      const gpu = await hasGpu()
      return send((id) => ({ type: 'load', id, repo, gpu }))
    },
    recognize: (audio: Float32Array<ArrayBufferLike>, language: string) => send((id) => ({ type: 'run', id, audio: audio as Float32Array, language })),
    async recognizeTimed(audio: Float32Array<ArrayBufferLike>, language: string): Promise<Line[]> {
      return JSON.parse(await send((id) => ({ type: 'run', id, audio: audio as Float32Array, language, timestamps: true }))) as Line[]
    },
    close() {
      worker.terminate()
      for (const entry of waiting.values()) entry.reject(new Error('closed'))
      waiting.clear()
    },
  }
}
