import { usePrefs } from '../i18n/prefs'
import { createEngine, releaseEngines } from './engine'

const asked: string[] = []
let broken = false
beforeEach(() => {
  releaseEngines()
  asked.length = 0
  broken = false
  usePrefs.setState({ speakers: true, gpu: false })
  vi.stubGlobal('Worker', class {
    onmessage: ((e: unknown) => void) | null = null
    onerror = null
    postMessage({ id, type }: { id: number; type: string }) {
      asked.push(type)
      const words = [{ text: 'Hallo', start: 0, end: 0.5 }, { text: 'Danke', start: 6, end: 6.5 }]
      const value = type === 'load' ? 'wasm' : type === 'run' ? JSON.stringify({ text: 'Hallo Danke', words }) : JSON.stringify([{ start: 0, end: 5, vector: [1, 0] }, { start: 5, end: 10, vector: [0, 1] }])
      queueMicrotask(() => this.onmessage?.({ data: type === 'voices' && broken ? { type: 'error', id, message: 'no network' } : { type: 'done', id, value } }))
    }
    terminate() {}
  })
})
afterEach(() => vi.unstubAllGlobals())

const heard = async () => {
  const engine = createEngine()
  await engine.load('x/whisper', () => {})
  const live = await engine.recognize(new Float32Array(160_000), 'de')
  const timed = await engine.recognizeTimed(new Float32Array(160_000), 'de')
  engine.close()
  return { live, timed }
}

it('tells the speaker of each word, live and written in one go', async () => {
  const { live, timed } = await heard()
  expect(live.words?.map((w) => w.speaker)).toEqual([0, 1])
  expect(timed.map((l) => [l.text, l.start, l.words![0].speaker])).toEqual([['Hallo', 0, 0], ['Danke', 6, 1]])
})

it('asks nothing about voices when the setting is off', async () => {
  usePrefs.setState({ speakers: false })
  const { live } = await heard()
  expect(asked).not.toContain('voices')
  expect(live.words?.[0]).not.toHaveProperty('speaker')
})

it('keeps the text when the voices cannot be told', async () => {
  broken = true
  expect((await heard()).live.text).toBe('Hallo Danke')
})
