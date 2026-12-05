// @vitest-environment node
import { currentWord, intoLines, shift } from './words'

const w = (text: string, start: number) => ({ text, start, end: start + 0.4 })

it('gathers words into lines at the end of a sentence, at a pause, or when a line grows long', () => {
  const lines = intoLines([w('Guten', 0), w('Morgen', 0.5), w('zusammen.', 1), w('Hier', 1.5), w('sind', 2), w('die', 5), w('Nachrichten', 5.5)])
  expect(lines.map((l) => l.text)).toEqual(['Guten Morgen zusammen.', 'Hier sind', 'die Nachrichten'])
  expect(lines[0]).toMatchObject({ start: 0, end: 1.4 })
  expect(lines[0].words).toHaveLength(3)
  expect(intoLines(Array.from({ length: 30 }, (_, i) => w('ja', i * 0.5))).map((l) => l.words!.length)).toEqual([14, 14, 2])
})

it('moves a line and its words along the recording', () => {
  expect(shift({ start: 1, end: 2, text: 'a', words: [w('a', 1)] }, 60)).toEqual({ start: 61, end: 62, text: 'a', words: [{ text: 'a', start: 61, end: 61.4 }] })
})

it('finds the word being said', () => {
  const lines = intoLines([w('Eins.', 0), w('Zwei', 1), w('drei', 2), w('vier.', 3)])
  expect(currentWord(lines, -1)).toEqual([-1, -1])
  expect(currentWord(lines, 2.1)).toEqual([0, 2])
  expect(currentWord(lines, 99)).toEqual([0, 3])
})
