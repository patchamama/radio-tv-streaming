import { usePrefs } from '../i18n/prefs'
import { createEngine, modelKept, releaseEngines } from './engine'

let made = 0
let killed = 0
const sent: { gpu?: boolean; compact?: boolean }[] = []
let answer = 'webgpu'
beforeEach(() => {
  releaseEngines()
  sent.length = 0
  answer = 'webgpu'
  made = 0
  killed = 0
  localStorage.removeItem('rg-gpu-trial')
  vi.stubGlobal('Worker', class {
    onmessage: ((e: unknown) => void) | null = null
    onerror = null
    constructor() {
      made++
    }
    postMessage(message: { id: number; gpu?: boolean }) {
      sent.push(message)
      queueMicrotask(() => this.onmessage?.({ data: { type: 'done', id: message.id, value: answer } }))
    }
    terminate() {
      killed++
    }
  })
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { gpu: { requestAdapter: async () => ({}) } }))
})
afterEach(() => vi.unstubAllGlobals())

const load = async (repo: string) => {
  const engine = createEngine()
  await engine.load(repo, () => {})
  engine.close()
}

const on = (userAgent: string, touches = 0) => {
  Object.defineProperty(navigator, 'userAgent', { value: userAgent, configurable: true })
  Object.defineProperty(navigator, 'maxTouchPoints', { value: touches, configurable: true })
}

it.each([
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', 5, 'tiny', true, true],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5, 'base', true, true],
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', 5, 'small', false, true],
  ['Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile', 5, 'base', true, true],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0, 'small', true, false],
])('uses the graphics processor, with lighter weights on phones (%s, %i, %s)', async (agent, touches, model, gpu, compact) => {
  on(agent, touches)
  await load(`onnx-community/whisper-${model}_timestamped`)
  expect(sent[0]).toMatchObject({ gpu })
  if (gpu) expect(sent[0]).toMatchObject({ compact })
})

it('stays on the processor after the graphics memory closed the page once', async () => {
  on('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', 5)
  localStorage.setItem('rg-gpu-trial', 'pending')
  await load('onnx-community/whisper-tiny')
  expect(sent[0].gpu).toBe(false)
  expect(localStorage.getItem('rg-gpu-trial')).toBe('failed')
})

it('forgets the trial when the page is left in the ordinary way, and respects the setting', async () => {
  on('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', 5)
  await load('onnx-community/whisper-tiny')
  expect(localStorage.getItem('rg-gpu-trial')).toBeTruthy()
  window.dispatchEvent(new Event('pagehide'))
  expect(localStorage.getItem('rg-gpu-trial')).toBeNull()
  usePrefs.setState({ gpu: false })
  await load('onnx-community/whisper-tiny')
  expect(sent[1].gpu).toBe(false)
  usePrefs.setState({ gpu: true })
})

it('keeps the model ready for the next time, so it is neither fetched nor loaded again', async () => {
  const persist = vi.fn(async () => true)
  vi.stubGlobal('navigator', { userAgent: 'Macintosh', maxTouchPoints: 0, storage: { persist } })
  await load('onnx-community/whisper-tiny')
  await load('onnx-community/whisper-tiny')
  expect([made, killed, sent.length]).toEqual([1, 0, 1])
  expect(persist).toHaveBeenCalled()
  await load('onnx-community/whisper-base')
  expect([made, killed]).toEqual([2, 1])
})

it('does not throw away a download when the transcription is stopped in the middle', async () => {
  on('Mozilla/5.0 (Macintosh)', 0)
  const engine = createEngine()
  const loading = engine.load('onnx-community/whisper-tiny', () => {})
  const closed = expect(loading).rejects.toThrow('closed')
  engine.close()
  await closed
  await load('onnx-community/whisper-tiny')
  expect([made, killed]).toEqual([1, 0])
})

it('tells a model that is already kept from one still to be downloaded', async () => {
  const keys = async () => ['https://huggingface.co/onnx-community/whisper-tiny/resolve/main/onnx/encoder_model.onnx', 'https://huggingface.co/onnx-community/whisper-tiny/resolve/main/onnx/decoder_model_merged_q4.onnx'].map((url) => ({ url }))
  vi.stubGlobal('caches', { open: async () => ({ keys }) })
  expect(await modelKept('onnx-community/whisper-tiny')).toBe(true)
  expect(await modelKept('onnx-community/whisper-base')).toBe(false)
})

it('shares one loaded model while another station is still being written down in the background', async () => {
  on('Mozilla/5.0 (Macintosh)', 0)
  const background = createEngine()
  await background.load('onnx-community/whisper-tiny', () => {})
  const other = createEngine()
  await other.load('onnx-community/whisper-tiny', () => {})
  expect([made, sent.length]).toEqual([1, 1])
  other.close()
  background.close()
  expect(killed).toBe(0)
  await load('onnx-community/whisper-tiny')
  expect(made).toBe(1)
})

it('keeps the model of whoever still uses it when another one is asked for', async () => {
  on('Mozilla/5.0 (Macintosh)', 0)
  const first = createEngine()
  await first.load('onnx-community/whisper-tiny', () => {})
  const second = createEngine()
  await second.load('onnx-community/whisper-base', () => {})
  expect([made, killed]).toEqual([2, 0])
  first.close()
  expect(killed).toBe(1)
  second.close()
  expect(killed).toBe(1)
})

it('hands on the text with the time of each word', async () => {
  on('Mozilla/5.0 (Macintosh)', 0)
  const engine = createEngine()
  await engine.load('onnx-community/whisper-tiny_timestamped', () => {})
  answer = JSON.stringify({ text: ' Guten Tag.', words: [{ text: ' Guten', start: 0, end: 0.5 }, { text: ' Tag.', start: 0.5, end: 1 }] })
  expect(await engine.recognize(new Float32Array(1), 'de')).toEqual({ text: 'Guten Tag.', words: [{ text: 'Guten', start: 0, end: 0.5 }, { text: 'Tag.', start: 0.5, end: 1 }] })
  expect(await engine.recognizeTimed(new Float32Array(1), 'de')).toMatchObject([{ start: 0, end: 1, text: 'Guten Tag.' }])
  engine.close()
})

it('hands the text on without what the model repeated while stuck, and then without word times', async () => {
  on('Mozilla/5.0 (Macintosh)', 0)
  const engine = createEngine()
  await engine.load('onnx-community/whisper-tiny_timestamped', () => {})
  const stuck = Array.from({ length: 6 }, (_, i) => ({ text: ' ja', start: i, end: i + 1 }))
  answer = JSON.stringify({ text: ' ja ja ja ja ja ja', words: stuck })
  expect(await engine.recognize(new Float32Array(1), 'de')).toEqual({ text: 'ja...' })
  expect(await engine.recognizeTimed(new Float32Array(1), 'de')).toEqual([{ start: 0, end: 6, text: 'ja...' }])
  engine.close()
})
