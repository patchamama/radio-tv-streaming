import { sentences } from './sentences'
import { tidy } from './tidy'
import { route } from './translate-route'
import type { Reply, Request } from './translate-worker'

/** Translates on the device, with a worker of its own. Closing it lets go of its models. */
export function createTranslator(from: string, to: string) {
  const steps = route(from, to)
  let worker: Worker | null = null
  const waiting = new Map<number, { resolve: (v: string) => void; reject: (e: Error) => void; progress?: (percent: number) => void }>()
  let next = 0
  const fail = (error: Error) => {
    for (const entry of waiting.values()) entry.reject(error)
    waiting.clear()
  }
  const ask = (message: (id: number) => Request, progress?: (percent: number) => void) =>
    new Promise<string>((resolve, reject) => {
      if (!worker) return reject(new Error('closed'))
      const id = ++next
      waiting.set(id, { resolve, reject, progress })
      worker.postMessage(message(id))
    })
  return {
    async load(progress: (percent: number) => void) {
      if (!steps.length) throw new Error(`No translation from ${from} to ${to}`)
      worker = new Worker(new URL('./translate-worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        const entry = waiting.get(data.id)
        if (data.type === 'progress') return entry?.progress?.(data.percent)
        waiting.delete(data.id)
        if (data.type === 'done') entry?.resolve(data.value)
        else entry?.reject(new Error(data.message))
      }
      worker.onerror = (e) => fail(new Error(e.message || 'Worker failed'))
      await ask((id) => ({ type: 'load', id, steps }), progress)
    },
    // One sentence at a time: given several, the models may answer with only some of them.
    async translate(text: string) {
      const done: string[] = []
      for (const sentence of sentences(text)) done.push(tidy(await ask((id) => ({ type: 'run', id, text: sentence }))))
      return done.join(' ')
    },
    close() {
      fail(new Error('closed'))
      worker?.terminate()
      worker = null
    },
  }
}
