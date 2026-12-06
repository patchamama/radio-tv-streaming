import { beepedSamples } from './beeped'
import { TONES } from './beep-sounds'

const rate = 8000
const audio = new Float32Array(rate * 4).fill(0.5)

it('puts a beep and a pause at the start of the word and at its end, and nothing else', () => {
  const out = beepedSamples(audio, 1, 2, 'beep', 0.5, rate)
  const beep = Math.round(TONES.beep.seconds * rate)
  const pause = 0.5 * rate
  expect(out.length).toBe(audio.length + 2 * (beep + pause))
  // The sentence before the word is untouched, then the beep, then silence, then the word goes on.
  expect(out[rate - 1]).toBe(0.5)
  expect(Math.max(...out.slice(rate, rate + beep).map(Math.abs))).toBeGreaterThan(0)
  expect(out[rate + beep + 10]).toBe(0)
  expect(out[rate + beep + pause]).toBe(0.5)
  expect(out[out.length - 1]).toBe(0.5)
})

it('leaves the sound as it was when beeps are taken away, and keeps the marks inside the sound', () => {
  expect(beepedSamples(audio, 1, 2, 'off', 0.5, rate)).toBe(audio)
  const wide = beepedSamples(audio, -3, 99, 'click', 0, rate)
  expect(wide.length).toBe(audio.length + 2 * Math.round(TONES.click.seconds * rate))
})
