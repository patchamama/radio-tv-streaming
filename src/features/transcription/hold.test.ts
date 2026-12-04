import { holdForText } from './hold'

function player() {
  const el = { paused: false, currentTime: 100, pause: vi.fn(() => (el.paused = true)), play: vi.fn(async () => void (el.paused = false)) }
  return el
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const tick = () => vi.advanceTimersByTime(300)

it('holds a recording until its text is ahead, and again, for longer, when playback catches up', () => {
  const el = player()
  const waits: boolean[] = []
  const hold = holdForText(el as unknown as HTMLMediaElement, new AbortController().signal, (held) => waits.push(held))
  tick()
  expect(el.paused).toBe(true)
  hold.upTo(105)
  tick()
  expect(el.paused).toBe(true)
  hold.upTo(110)
  tick()
  expect(el.paused).toBe(false)
  el.currentTime = 109.5
  tick()
  expect(el.paused).toBe(true)
  hold.upTo(119)
  tick()
  expect(el.paused).toBe(true)
  hold.upTo(123)
  tick()
  expect(el.paused).toBe(false)
  expect(waits).toEqual([true, false, true, false])
})

it('lets go once everything is written, or when stopped', () => {
  const el = player()
  const abort = new AbortController()
  holdForText(el as unknown as HTMLMediaElement, abort.signal, () => {})
  tick()
  abort.abort()
  expect(el.paused).toBe(false)
  const other = player()
  const hold = holdForText(other as unknown as HTMLMediaElement, new AbortController().signal, () => {})
  tick()
  hold.done()
  expect(other.paused).toBe(false)
  tick()
  expect(other.paused).toBe(false)
})

it('does not fight a listener who presses play while it waits', () => {
  const el = player()
  holdForText(el as unknown as HTMLMediaElement, new AbortController().signal, () => {})
  tick()
  void el.play()
  tick()
  tick()
  expect(el.paused).toBe(false)
})
