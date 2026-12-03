// @vitest-environment node
import { createSplitter, resample } from './pcm'

const tone = (n: number, v = 0.4) => new Float32Array(n).fill(v)

describe('resample', () => {
  it('converts to the target rate', () => {
    expect(resample(tone(48000), 48000, 16000)).toHaveLength(16000)
    expect(resample(tone(100), 16000, 16000)).toHaveLength(100)
  })
})

describe('createSplitter', () => {
  const rate = 100
  it('cuts at a pause once the minimum length is reached', () => {
    const push = createSplitter(rate, 4, 10)
    expect(push(tone(200))).toBeNull()
    expect(push(tone(50, 0))).toBeNull()
    expect(push(tone(200))).toBeNull()
    expect(push(tone(50, 0))).toHaveLength(500)
  })
  it('never exceeds the maximum length', () => {
    const push = createSplitter(rate, 4, 10)
    const lengths = Array.from({ length: 25 }, () => push(tone(100))?.length).filter(Boolean)
    expect(lengths).toEqual([1000, 1000])
  })
})
