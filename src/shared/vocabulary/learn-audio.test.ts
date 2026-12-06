import { assemble, passes, type Pieces } from './learn-audio'
import type { Entry } from './store'

const e = (id: string, word: string, translation?: string) => ({ id, word, translation, lang: 'de', into: 'es', line: '', at: 1, updatedAt: 1, source: { title: 'x' } }) as unknown as Entry
const rate = 10
// Each piece is a run of one number, so that the order can be read in the result.
const run = (value: number, seconds: number) => new Float32Array(seconds * rate).fill(value)
const pieces: Pieces = { word: async () => run(1, 1), meaning: async () => run(2, 1), beep: run(3, 0.5) }

const read = (sound: Float32Array) => {
  const out: [number, number][] = []
  for (const v of sound) {
    if (out.at(-1)?.[0] === v) out.at(-1)![1]++
    else out.push([v, 1])
  }
  return out
}

it('says each word, waits, beeps and says the meaning, with a pause before the next', async () => {
  const sound = await assemble([e('a', 'Haus', 'casa')], { direction: 'forward', gap: 2, between: 1, rate }, pieces)
  expect(read(sound)).toEqual([[1, 10], [0, 20], [3, 5], [2, 10], [0, 10]])
})

it('says the meaning first when the words go the other way, and both ways one after the other', async () => {
  const reverse = await assemble([e('a', 'Haus', 'casa')], { direction: 'reverse', gap: 1, between: 0, rate }, pieces)
  expect(read(reverse)).toEqual([[2, 10], [0, 10], [3, 5], [1, 10]])
  const both = await assemble([e('a', 'Haus', 'casa'), e('b', 'Hund', 'perro')], { direction: 'both', gap: 0, between: 0, rate }, pieces)
  // Two words one way (word, beep, meaning) and the same two the other way (meaning, beep, word); the two meanings between them run together.
  expect(read(both).map(([v]) => v)).toEqual([1, 3, 2, 1, 3, 2, 3, 1, 2, 3, 1])
  expect(passes('both')).toEqual(['forward', 'reverse'])
})

it('leaves out a word without a meaning or without sound, reports its progress and can be stopped', async () => {
  const progress: number[] = []
  const sound = await assemble([e('a', 'Haus'), e('b', 'Hund', 'perro')], { direction: 'forward', gap: 0, between: 0, rate }, { ...pieces, word: async (x) => (x.id === 'b' ? null : run(1, 1)) }, (p) => progress.push(p))
  expect(sound).toHaveLength(0)
  expect(progress.at(-1)).toBe(1)
  const abort = new AbortController()
  abort.abort()
  await expect(assemble([e('a', 'Haus', 'casa')], { direction: 'forward', gap: 0, rate }, pieces, undefined, abort.signal)).rejects.toThrow('Stopped')
})
