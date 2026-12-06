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
  audio.currentTime = 0.5
  frame()
  expect(marks).toEqual([])
  audio.currentTime = 1.01
  frame()
  expect(marks).toEqual(['start'])
  expect(audio.pause).toHaveBeenCalledTimes(1)
  // Still held: the beep and the half second after it.
  await vi.advanceTimersByTimeAsync(500)
  expect(audio.play).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(200)
  expect(audio.play).toHaveBeenCalledTimes(1)
  audio.currentTime = 1.31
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
