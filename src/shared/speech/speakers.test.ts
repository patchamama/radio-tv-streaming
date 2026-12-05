import { createVoices, labelWords, stretches } from './speakers'

const segment = (id: number, start: number, end: number) => ({ id, start, end })

it('keeps the stretches where one voice speaks long enough to be told apart', () => {
  expect(stretches([segment(3, 0, 5), segment(0, 5, 5.3), segment(2, 5.3, 7), segment(2, 7, 10), segment(5, 10, 11), segment(1, 11, 11.4)])).toEqual([
    { start: 0, end: 5 },
    { start: 5.3, end: 10 },
  ])
})

it('knows a voice again, and tells another one apart', () => {
  const voices = createVoices()
  expect(voices.name([1, 0, 0], 5)).toBe(0)
  expect(voices.name([0, 1, 0], 5)).toBe(1)
  expect(voices.name([0.9, 0.2, 0], 5)).toBe(0)
  expect(voices.name([0.1, 0.95, 0], 1)).toBe(1)
})

it('takes no new voice from a stretch too short to be sure of', () => {
  const voices = createVoices()
  voices.name([1, 0, 0], 5)
  expect(voices.name([0, 0, 1], 1)).toBeUndefined()
  expect(voices.name([0, 0, 1], 3)).toBe(1)
})

it('places a word by its beginning, as the model draws the last one out over the pause', () => {
  const [word] = labelWords([{ text: 'a', start: 4.6, end: 7 }], [{ start: 0, end: 5, speaker: 0 }, { start: 5.3, end: 10, speaker: 1 }])
  expect(word.speaker).toBe(0)
})

it('gives each word the voice heard while it is said, or the one before it', () => {
  const word = (start: number) => ({ text: 'a', start, end: start + 0.4 })
  expect(labelWords([word(0), word(2), word(5), word(6), word(20)], [{ start: 0, end: 5, speaker: 0 }, { start: 5.3, end: 10, speaker: 1 }]).map((w) => w.speaker)).toEqual([0, 0, 0, 1, 1])
  expect(labelWords([word(0)], [])).toEqual([word(0)])
})
