import { speakInBrowser } from './speech-out'

class Utterance {
  lang = ''
  volume = 1
  rate = 1
  voice: unknown = null
  onstart: (() => void) | null = null
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(public text: string) {}
}

let spoken: Utterance[]
const install = (behaviour: (u: Utterance) => void) => {
  spoken = []
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance)
  vi.stubGlobal('speechSynthesis', {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => [{ name: 'Anna', lang: 'de_DE' }, { name: 'Mónica', lang: 'es-ES' }],
    resume: vi.fn(),
    cancel: vi.fn(),
    speak: (u: Utterance) => { spoken.push(u); behaviour(u) },
  })
}
beforeEach(() => vi.useFakeTimers())
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

it('answers true when the voice was heard begin and end, with the voice chosen and its own language', async () => {
  install((u) => { u.onstart?.(); setTimeout(() => u.onend?.(), 500) })
  const done = speakInBrowser('Guten Tag', 'de', 'Anna')
  await vi.advanceTimersByTimeAsync(600)
  expect(await done).toBe(true)
  expect(spoken[0].voice).toMatchObject({ name: 'Anna' })
  expect(spoken[0].lang).toBe('de_DE')
})

it('answers false when the browser never begins, instead of waiting for ever', async () => {
  install(() => {})
  const done = speakInBrowser('Buenos días', 'es')
  await vi.advanceTimersByTimeAsync(3500)
  expect(await done).toBe(false)
})

it('goes on after the time the text can take when the browser never says it ended', async () => {
  install((u) => u.onstart?.())
  const done = speakInBrowser('Hola', 'es')
  await vi.advanceTimersByTimeAsync(5000)
  expect(await done).toBe(true)
})

it('clears a queue left stuck before saying the next sentence', async () => {
  install((u) => { u.onstart?.(); u.onend?.() })
  const synth = (globalThis as unknown as { speechSynthesis: { speaking: boolean; cancel: ReturnType<typeof vi.fn> } }).speechSynthesis
  synth.speaking = true
  const done = speakInBrowser('Hallo', 'de')
  await vi.advanceTimersByTimeAsync(200)
  await done
  expect(synth.cancel).toHaveBeenCalled()
})
