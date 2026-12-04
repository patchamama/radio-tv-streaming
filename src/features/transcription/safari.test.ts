import { playerChunks, TapError } from './player-tap'

afterEach(() => vi.unstubAllGlobals())

it('gives up on the player audio, without rerouting it, when the browser keeps the audio context asleep', async () => {
  vi.useFakeTimers()
  const reroute = vi.fn()
  const close = vi.fn(async () => {})
  vi.stubGlobal('AudioContext', class {
    state = 'suspended'
    resume = () => new Promise<void>(() => {})
    createMediaElementSource = reroute
    close = close
  })
  const element = document.createElement('audio')
  element.dataset.cors = 'yes'
  const first = playerChunks(element, new AbortController().signal).next()
  const failed = expect(first).rejects.toBeInstanceOf(TapError)
  await vi.advanceTimersByTimeAsync(3000)
  await failed
  expect(reroute).not.toHaveBeenCalled()
  expect(close).toHaveBeenCalled()
  vi.useRealTimers()
})
