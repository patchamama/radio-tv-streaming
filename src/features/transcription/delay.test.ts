import { createDelay, LONGEST, nextDelay } from './delay'

const node = () => {
  const self = { connect: vi.fn((to: unknown) => to), disconnect: vi.fn() }
  return self
}
const audio = () => {
  const line = { ...node(), delayTime: { value: 0 } }
  const gain = { ...node(), gain: { value: 1 } }
  const context = { destination: {}, createDelay: vi.fn(() => line), createGain: vi.fn(() => gain), suspend: vi.fn(async () => {}), resume: vi.fn(async () => {}) }
  return { context: context as unknown as AudioContext, fake: context, line, gain }
}

it('grows while lines arrive after their sound was heard, and stays once they arrive in time', () => {
  expect(nextDelay(10, -2)).toBe(10)
  expect(nextDelay(10, 3.2)).toBe(16)
  expect(nextDelay(LONGEST - 1, 30)).toBe(LONGEST)
})

it('plays the copied sound late and silences the player itself, giving it back at the end', () => {
  const { context, fake, line, gain } = audio()
  const element = document.createElement('audio')
  const source = node()
  const abort = new AbortController()
  const changes: (number | null)[] = []
  const delay = createDelay(10, (s) => changes.push(s))
  delay.attach(context, source as unknown as AudioNode, element, abort.signal, false)
  expect(element.muted).toBe(true)
  expect(source.connect).toHaveBeenCalledWith(line)
  expect(line.delayTime.value).toBe(10)
  delay.set(14)
  expect(line.delayTime.value).toBe(14)
  delay.quiet(true)
  expect(gain.gain.value).toBe(0)
  element.dispatchEvent(new Event('pause'))
  expect(fake.suspend).toHaveBeenCalled()
  element.dispatchEvent(new Event('play'))
  expect(fake.resume).toHaveBeenCalled()
  abort.abort()
  expect(element.muted).toBe(false)
  expect(source.disconnect).toHaveBeenCalledWith(line)
  expect(changes).toEqual([10, 14, null])
})

it('takes the place of the direct sound where the player had to be rerouted', () => {
  const { context, fake } = audio()
  const element = document.createElement('audio')
  const source = node()
  const abort = new AbortController()
  createDelay(10, () => {}).attach(context, source as unknown as AudioNode, element, abort.signal, true)
  expect(element.muted).toBe(false)
  expect(source.disconnect).toHaveBeenCalledWith(fake.destination)
  abort.abort()
  expect(source.connect).toHaveBeenLastCalledWith(fake.destination)
})

it('lets the buttons of the player silence and turn down the delayed sound, never doubling it', () => {
  const { context, gain } = audio()
  const element = document.createElement('audio')
  const abort = new AbortController()
  createDelay(10, () => {}).attach(context, node() as unknown as AudioNode, element, abort.signal, false)
  const press = () => {
    element.muted = false
    element.dispatchEvent(new Event('volumechange'))
  }
  press()
  expect(element.muted).toBe(true)
  expect(gain.gain.value).toBe(0)
  press()
  expect(gain.gain.value).toBe(1)
  element.volume = 0.25
  element.dispatchEvent(new Event('volumechange'))
  expect(gain.gain.value).toBe(0.25)
})
