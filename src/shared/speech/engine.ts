import { usePrefs } from '../i18n/prefs'
import type { Line } from './session'
import { tidy } from './tidy'
import type { Reply, Request } from './worker'

/** iPads present themselves as Macs with a touch screen. */
const isAppleMobile = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const isPhone = () => isAppleMobile() || /Android/.test(navigator.userAgent)

/** Holds the page that is trying the graphics processor of a phone, or 'failed' once one died doing so. */
export const GPU_TRIAL = 'rg-gpu-trial'
const PAGE = Math.random().toString(36).slice(2)
let onGpu = 0

/** A worker that is no longer in use keeps its model this long, ready for the next time. */
const IDLE = 10 * 60_000

/**
 * Phones have little memory for the graphics processor, and a browser that runs out of it closes the
 * page without warning. So the trial is noted down first: finding the note of another page that never
 * finished means it died, and from then on the processor is used.
 */
async function chooseGpu(repo: string) {
  if (!usePrefs.getState().gpu) return false
  if (isPhone()) {
    // The larger model does not fit, nor do two at once.
    if (repo.endsWith('small') || onGpu) return false
    const trial = localStorage.getItem(GPU_TRIAL)
    if (trial && trial !== PAGE) {
      localStorage.setItem(GPU_TRIAL, 'failed')
      return false
    }
  }
  const gpu = (navigator as { gpu?: { requestAdapter: (o?: object) => Promise<unknown> } }).gpu
  if (!(await gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null))) return false
  if (isPhone()) {
    localStorage.setItem(GPU_TRIAL, PAGE)
    window.addEventListener('pagehide', passed, { once: true })
  }
  return true
}

function passed() {
  if (localStorage.getItem(GPU_TRIAL) === PAGE) localStorage.removeItem(GPU_TRIAL)
}

interface Host {
  worker: Worker
  waiting: Map<number, { resolve: (v: string) => void; reject: (e: Error) => void }>
  next: number
  progress: Set<(percent: number) => void>
  users: number
  /** Which model it was asked for, and the answer: the device it runs on. */
  key: string
  device: Promise<string>
  gpu: boolean
  broken: boolean
}

/** The model asked for last. Whoever wants the same one shares it, so it is never loaded twice. */
let latest: Host | null = null
let idle: ReturnType<typeof setTimeout> | undefined

function send(host: Host, message: (id: number) => Request, transfer: Transferable[] = []) {
  return new Promise<string>((resolve, reject) => {
    const id = ++host.next
    host.waiting.set(id, { resolve, reject })
    host.worker.postMessage(message(id), transfer)
  })
}

function end(host: Host) {
  if (host.gpu) onGpu--
  host.gpu = false
  host.broken = true
  host.worker.terminate()
}

function drop() {
  clearTimeout(idle)
  if (latest && !latest.users) {
    end(latest)
    latest = null
  }
}

function take(repo: string, key: string): Host {
  if (latest && latest.key === key && !latest.broken) clearTimeout(idle)
  else {
    drop()
    latest = start(repo, key)
  }
  latest.users++
  return latest
}

function leave(host: Host) {
  host.users--
  if (host.users) return
  if (host !== latest) return end(host)
  if (host.broken) return drop()
  idle = setTimeout(drop, IDLE)
}

/** Lets go of any model still held in memory that nobody is using. */
export function releaseEngines() {
  drop()
}

function start(repo: string, key: string): Host {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  const host: Host = { worker, waiting: new Map(), next: 0, progress: new Set(), users: 0, key, device: Promise.resolve(''), gpu: false, broken: false }
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    if (data.type === 'progress') return host.progress.forEach((tell) => tell(data.percent))
    const entry = host.waiting.get(data.id)
    host.waiting.delete(data.id)
    if (data.type === 'done') entry?.resolve(data.value)
    else entry?.reject(new Error(data.message))
  }
  worker.onerror = (e) => {
    host.broken = true
    for (const entry of host.waiting.values()) entry.reject(new Error(e.message || 'Worker failed'))
    host.waiting.clear()
  }
  // Without this a browser short of room may delete the model, and it would have to be fetched again.
  void navigator.storage?.persist?.()
  host.device = (async () => {
    const gpu = await chooseGpu(repo)
    // Phones get lighter weights: the same model in a fraction of the memory.
    const device = await send(host, (id) => ({ type: 'load', id, repo, gpu, compact: isPhone() }))
    if (device === 'webgpu') {
      host.gpu = true
      onGpu++
    }
    return device
  })()
  host.device.catch(() => (host.broken = true))
  return host
}

/** Whether the files of a model are already in the browser, so that using it downloads nothing. */
export async function modelKept(repo: string): Promise<boolean> {
  const cache = await globalThis.caches?.open('transformers-cache').catch(() => null)
  const keys = (await cache?.keys().catch(() => [])) ?? []
  return keys.filter((k) => k.url.includes(`/${repo}/`) && k.url.endsWith('.onnx')).length >= 2
}

export function createEngine() {
  let host: Host | null = null
  let told: ((percent: number) => void) | null = null
  /** What this user of the model is still waiting for; closing gives up on it without stopping the worker. */
  const pending = new Set<(e: Error) => void>()
  const mine = <T,>(work: Promise<T>) =>
    new Promise<T>((resolve, reject) => {
      pending.add(reject)
      work.then(resolve, reject).finally(() => pending.delete(reject))
    })
  const ask = async (message: (id: number) => Request) => {
    if (!host) throw new Error('closed')
    const answer = await mine(send(host, message))
    passed()
    return answer
  }
  return {
    load(repo: string, onProgress: (percent: number) => void) {
      const key = `${repo}:${usePrefs.getState().gpu}`
      host = take(repo, key)
      told = onProgress
      host.progress.add(told)
      return mine(host.device)
    },
    recognize: async (audio: Float32Array<ArrayBufferLike>, language: string) => tidy(await ask((id) => ({ type: 'run', id, audio: audio as Float32Array, language }))),
    async recognizeTimed(audio: Float32Array<ArrayBufferLike>, language: string): Promise<Line[]> {
      const lines = JSON.parse(await ask((id) => ({ type: 'run', id, audio: audio as Float32Array, language, timestamps: true }))) as Line[]
      return lines.map((line) => ({ ...line, text: tidy(line.text) }))
    },
    close() {
      for (const reject of pending) reject(new Error('closed'))
      pending.clear()
      if (!host) return
      host.progress.delete(told!)
      leave(host)
      host = null
    },
  }
}
