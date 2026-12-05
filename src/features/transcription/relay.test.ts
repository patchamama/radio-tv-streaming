import { createRelay, CUSHION } from './relay'

function fake() {
  const started: { at: number; length: number }[] = []
  const gain = { gain: { value: 1 }, connect: () => {}, disconnect: () => {} }
  const context = {
    currentTime: 0,
    destination: {},
    createGain: () => gain,
    decodeAudioData: async (data: ArrayBuffer) => ({ duration: data.byteLength }),
    createBufferSource: () => {
      const source = { buffer: null as { duration: number } | null, connect: () => {}, stop: vi.fn(), start: (at: number) => started.push({ at, length: source.buffer!.duration }) }
      return source
    },
    suspend: vi.fn(async () => {}),
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
  }
  return { context, started, gain }
}
const piece = (start: number, end: number) => ({ start, end, bytes: new ArrayBuffer(end - start) })

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

function setUp(extra = 0) {
  const parts = fake()
  const element = document.createElement('audio')
  const abort = new AbortController()
  const changed = vi.fn()
  const relay = createRelay(parts.context as unknown as AudioContext, element, abort.signal, extra, changed)
  const at = async (seconds: number) => {
    parts.context.currentTime = seconds
    await vi.advanceTimersByTimeAsync(250)
  }
  return { ...parts, element, abort, changed, relay, at }
}

it('silences the player and sounds each piece only once its text is there, one after another', async () => {
  const { relay, started, element, at } = setUp()
  expect(element.muted).toBe(true)
  relay.push(piece(0, 10))
  relay.push(piece(10, 20))
  await at(12)
  expect(started).toEqual([])
  expect(relay.heard()).toBe(-1)
  relay.release(10)
  await at(12.1)
  await at(12 + CUSHION)
  expect(started).toEqual([{ at: 12 + CUSHION, length: 10 }])
  relay.release(20)
  await at(12 + CUSHION + 9.8)
  expect(started[1]).toEqual({ at: 22 + CUSHION, length: 10 })
  await at(12 + CUSHION + 4)
  expect(relay.heard()).toBeCloseTo(4)
})

it('takes more room each time the text arrives too late', async () => {
  const { relay, started, at } = setUp()
  relay.push(piece(0, 10))
  relay.release(10)
  await at(0)
  await at(CUSHION)
  relay.push(piece(10, 20))
  await at(30)
  relay.release(20)
  await at(30.1)
  await at(30 + CUSHION * 2)
  expect(started[1].at).toBeCloseTo(30.1 + CUSHION * 2, 0)
})

it('plays later by the seconds asked for by hand, also when they change on the way', async () => {
  const { relay, started, at } = setUp(5)
  relay.push(piece(0, 10))
  relay.push(piece(10, 20))
  relay.release(10)
  relay.release(20)
  await at(0)
  await at(CUSHION + 5)
  expect(started[0].at).toBe(CUSHION + 5)
  relay.extra(8)
  await at(CUSHION + 5 + 10 + 2.9)
  expect(started[1].at).toBe(CUSHION + 5 + 10 + 3)
})

it('says how late it sounds, follows pause and the mute button, and gives the player back', async () => {
  const { relay, element, abort, changed, context, gain, at } = setUp()
  relay.push(piece(0, 10))
  relay.release(10)
  await at(11)
  await at(11 + CUSHION)
  expect(changed).toHaveBeenLastCalledWith(11 + CUSHION)
  element.dispatchEvent(new Event('pause'))
  expect(context.suspend).toHaveBeenCalled()
  element.dispatchEvent(new Event('play'))
  element.muted = false
  element.dispatchEvent(new Event('volumechange'))
  expect(element.muted).toBe(true)
  expect(gain.gain.value).toBe(0)
  abort.abort()
  expect(element.muted).toBe(false)
  expect(context.close).toHaveBeenCalled()
  expect(changed).toHaveBeenLastCalledWith(null)
})
