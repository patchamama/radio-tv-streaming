import { byTurns, createVoices, labelWords, stretches } from './speakers'

const segment = (id: number, start: number, end: number) => ({ id, start, end })

it('keeps the stretches where one voice speaks long enough to be told apart', () => {
  expect(stretches([segment(3, 0, 5), segment(0, 5, 5.3), segment(2, 5.3, 7), segment(2, 7, 10), segment(5, 10, 11), segment(1, 11, 11.4)])).toEqual([
    { start: 0, end: 5, apart: true },
    { start: 5.3, end: 10, apart: true },
  ])
  expect(stretches([segment(2, 0, 5), segment(0, 5, 6), segment(2, 6, 7)]).map((s) => s.apart)).toEqual([false, false])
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

it('believes a short new voice sooner where the sound itself shows two of them', () => {
  const voices = createVoices()
  voices.name([1, 0], 5)
  expect(voices.name([0, 1], 1, true)).toBe(1)
})

const say = (text: string, speaker: number, start: number) => ({ text, speaker, start, end: start + 0.5 })

it('starts a paragraph of its own where the voice changes in the middle of one', () => {
  const words = [say('Und', 0, 10), say('nun?', 0, 11), say('Ja,', 1, 12), say('gut.', 1, 13)]
  expect(byTurns({ start: 10, end: 20, text: 'Und nun? Ja, gut.', words }, ['¿Y ahora?', 'Sí, bien.'])).toEqual([
    { start: 10, end: 11.5, text: 'Und nun?', words: words.slice(0, 2), translation: '¿Y ahora?' },
    { start: 12, end: 20, text: 'Ja, gut.', words: words.slice(2), translation: 'Sí, bien.' },
  ])
})

it('leaves a paragraph of one voice, or without word times, as it is', () => {
  const line = { start: 0, end: 1, text: 'a b', words: [say('a', 0, 0), say('b', 0, 0.5)] }
  expect(byTurns(line)).toEqual([line])
  expect(byTurns({ start: 0, end: 1, text: 'a' })).toEqual([{ start: 0, end: 1, text: 'a' }])
})

it('moves a change of voice by one word to where the sentence ends', () => {
  const word = (text: string, start: number) => ({ text, start, end: start + 0.4 })
  const turns = [{ start: 0, end: 2, speaker: 0 }, { start: 2, end: 6, speaker: 1 }]
  const late = [word('Wetter', 0), word('in', 1), word('Bonn.', 2.1), word('Danke', 3), word('sehr', 4)]
  expect(labelWords(late, turns).map((w) => w.speaker)).toEqual([0, 0, 0, 1, 1])
  const early = [word('Wetter.', 0), word('Danke', 1.5), word('sehr', 2.5), word('auch', 3)]
  expect(labelWords(early, turns).map((w) => w.speaker)).toEqual([0, 1, 1, 1])
})

it('takes the first words of a question to who asks it, when the change is found a moment late', () => {
  const said = [['alles', 67.3], ['nicht', 67.5], ['zusammen.', 67.6], ['Was', 68.1], ['ist', 68.2], ['das', 68.3], ['hier,', 68.5], ['dass', 68.7], ['ich', 68.9]] as const
  const words = said.map(([text, start]) => ({ text, start, end: start + 0.2 }))
  expect(labelWords(words, [{ start: 60, end: 68.65, speaker: 1 }, { start: 68.65, end: 70, speaker: 0 }]).map((w) => w.speaker)).toEqual([1, 1, 1, 0, 0, 0, 0, 0, 0])
})
