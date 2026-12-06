import { usePrefs } from '../../shared/i18n/prefs'
import { TONES, toneOf, toneSamples } from '../../shared/vocabulary/beep-sounds'
import { watchWord } from './beep'

let frames: (() => void)[] = []
beforeEach(() => {
  vi.useFakeTimers()
  frames = []
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f))
  vi.stubGlobal('cancelAnimationFrame', () => {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const frame = () => frames.shift()?.()
const sound = () => ({ currentTime: 0, pause: vi.fn(), play: vi.fn(async () => {}) }) as unknown as HTMLMediaElement & { pause: ReturnType<typeof vi.fn>; play: ReturnType<typeof vi.fn> }

it('beeps once at the start and once at the end of the word, holding the sentence for the beep and the pause each time', async () => {
  const audio = sound()
  const marks: string[] = []
  watchWord(audio, 1, 1.3, 0.5, (m) => marks.push(m))
  // The start is marked a little before the word, so that the stopped sentence does not cut its first sound.
  audio.currentTime = 0.5
  frame()
  expect(marks).toEqual([])
  audio.currentTime = 0.76
  frame()
  expect(marks).toEqual(['start'])
  expect(audio.pause).toHaveBeenCalledTimes(1)
  // Still held: the beep and the half second after it.
  await vi.advanceTimersByTimeAsync(500)
  expect(audio.play).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(200)
  expect(audio.play).toHaveBeenCalledTimes(1)
  // And the end a little after the word, so that its last sound is heard whole.
  audio.currentTime = 1.35
  frame()
  expect(marks).toEqual(['start'])
  audio.currentTime = 1.43
  frame()
  expect(marks).toEqual(['start', 'end'])
  expect(audio.pause).toHaveBeenCalledTimes(2)
})

it('does not mix up the two marks of a very short word that were passed in the same moment', () => {
  const audio = sound()
  const marks: string[] = []
  watchWord(audio, 1, 1.05, 0, (m) => marks.push(m))
  audio.currentTime = 1.2
  frame()
  expect(marks).toEqual(['start'])
  frame()
  expect(marks).toEqual(['start', 'end'])
})

it('goes on at once with no pause chosen beyond the beep, and stops watching when asked', async () => {
  const audio = sound()
  const stop = watchWord(audio, 1, 2, 0, () => {})
  audio.currentTime = 1.1
  frame()
  await vi.advanceTimersByTimeAsync(130)
  expect(audio.play).toHaveBeenCalledTimes(1)
  stop()
})

describe('the sound of the beep', () => {
  beforeEach(() => usePrefs.setState({ beepSound: 'beep' }))
  afterEach(() => usePrefs.setState({ beepSound: 'beep' }))

  it('goes on without stopping when beeps are taken away', () => {
    usePrefs.setState({ beepSound: 'off' })
    const audio = sound()
    watchWord(audio, 1, 2, 0.5)
    audio.currentTime = 1.5
    expect(frames).toHaveLength(0)
    expect(audio.pause).not.toHaveBeenCalled()
  })

  it('holds the sentence for as long as the chosen sound lasts, plus the pause', async () => {
    usePrefs.setState({ beepSound: 'bell' })
    const audio = sound()
    watchWord(audio, 1, 2, 0.5, () => {})
    audio.currentTime = 1.1
    frame()
    await vi.advanceTimersByTimeAsync(900)
    expect(audio.play).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(100)
    expect(audio.play).toHaveBeenCalledTimes(1)
  })

  it('makes samples of every sound, with its own pitch at the start and at the end of a word', () => {
    for (const [name, tone] of Object.entries(TONES)) {
      const start = toneSamples(tone, 'start', 8000)
      expect(start.length, name).toBe(Math.round(tone.seconds * 8000))
      expect(Math.max(...start.map(Math.abs)), name).toBeGreaterThan(0)
      expect(Math.max(...start.map(Math.abs)), name).toBeLessThanOrEqual(tone.volume + 1e-6)
    }
    expect(toneOf('off')).toBeNull()
    expect(Array.from(toneSamples(TONES.beep, 'start', 8000).slice(0, 40))).not.toEqual(Array.from(toneSamples(TONES.beep, 'end', 8000).slice(0, 40)))
  })
})
