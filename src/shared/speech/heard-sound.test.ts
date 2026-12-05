import { transcribeAll } from '../../features/transcription/full'
import { soundOf } from './heard-sound'
import { transcribe, type Chunk, type Line } from './session'

const tone = (seconds: number, value: number) => new Float32Array(seconds * 16_000).fill(value)

async function* chunks(list: Chunk[]) {
  yield* list
}

const write = async (list: Chunk[], texts: string[]) => {
  const lines: Line[] = []
  await transcribe(chunks(list), { recognize: async () => texts.shift()!, position: () => null, signal: new AbortController().signal, onLine: (l) => lines.push(l) })
  return lines
}

it('keeps the sound each line was written from, also for a line still coming out', async () => {
  const [first, second] = await write([{ audio: tone(2, 0.5), start: 10, end: 12 }, { audio: tone(1, -0.5), start: 12, end: 13 }], ['Das Haus ist groß', 'Der Hund'])
  expect(soundOf(first)?.length).toBe(32_000)
  expect(soundOf({ ...first, text: 'Das Haus' })?.[0]).toBeCloseTo(0.5, 2)
  expect(soundOf(second)?.[0]).toBeCloseTo(-0.5, 2)
  expect(soundOf({ ...first, text: 'Another station' })).toBeNull()
})

it('keeps the sound of the lines of a whole file too', async () => {
  const audio = new Float32Array(4 * 16_000).fill(0.25)
  const [, second] = await transcribeAll(chunks([{ audio, start: 100, end: 104 }]), { duration: 104, recognize: async () => [{ start: 0, end: 1, text: 'eins' }, { start: 1, end: 3, text: 'zwei' }], signal: new AbortController().signal, onProgress: () => {} })
  expect(soundOf(second)?.length).toBe(2 * 16_000)
})

it('lets the oldest sound go after ten minutes', async () => {
  const [old] = await write([{ audio: tone(30, 0.5), start: 500, end: 530 }], ['alt'])
  await write(Array.from({ length: 21 }, (_, i) => ({ audio: tone(30, 0.5), start: 600 + i * 30, end: 630 + i * 30 })), Array(21).fill('neu'))
  expect(soundOf(old)).toBeNull()
})
