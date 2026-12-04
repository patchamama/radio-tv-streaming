import { canSeek, createRecorder, fresh, liveEdge, toWav } from './rewind'
import type { Chunk } from '../../shared/speech/session'

const chunk = (start: number, end: number, value = 0.5): Chunk => ({ start, end, audio: new Float32Array(16_000 * (end - start)).fill(value) })
const media = (...ranges: [number, number][]) => ({ seekable: { length: ranges.length, start: (i: number) => ranges[i][0], end: (i: number) => ranges[i][1] } }) as unknown as HTMLMediaElement

it('gives back what was heard from a moment on, and says which moment is sounding', () => {
  const recorder = createRecorder()
  recorder.add(chunk(100, 104))
  recorder.add(chunk(110, 112))
  const part = recorder.from(102)!
  expect(part.samples.length).toBe(16_000 * 6)
  expect(part.timeAt(1)).toBe(101)
  expect(part.timeAt(5)).toBe(111)
  expect(recorder.from(110)!.samples.length).toBe(16_000 * 2)
  expect(recorder.from(50)).toBeNull()
  expect(recorder.from(112)).toBeNull()
})

it('keeps only the last minutes', () => {
  const recorder = createRecorder(8)
  for (let at = 0; at < 20; at += 4) recorder.add(chunk(at, at + 4))
  expect(recorder.from(0)).toBeNull()
  expect(recorder.from(12)!.samples.length).toBe(16_000 * 8)
})

it('writes a playable WAV file', async () => {
  const wav = toWav(createRecorderSamples())
  expect(wav.type).toBe('audio/wav')
  expect(wav.size).toBe(44 + 4)
  const head = new TextDecoder().decode((await wav.arrayBuffer()).slice(0, 12))
  expect(head.startsWith('RIFF')).toBe(true)
  expect(head.endsWith('WAVE')).toBe(true)
})
const createRecorderSamples = () => new Int16Array([1, -1])

it('knows how far back a stream lets the player go', () => {
  expect(canSeek(media([100, 400]), 250)).toBe(true)
  expect(canSeek(media([100, 400]), 50)).toBe(false)
  expect(canSeek(media(), 50)).toBe(false)
  expect(liveEdge(media([100, 400]))).toBe(397)
  expect(liveEdge(media())).toBeNull()
})

it('does not transcribe again what is heard a second time after going back', async () => {
  async function* heard() {
    yield chunk(100, 104)
    yield chunk(104, 108)
    // The player went back: the piece around the jump and the repeated one.
    yield { ...chunk(0, 4), start: 108, end: 20 }
    yield chunk(20, 24)
    yield chunk(108, 112)
  }
  const kept: number[] = []
  for await (const c of fresh(heard())) kept.push(c.start)
  expect(kept).toEqual([100, 104, 108])
})
