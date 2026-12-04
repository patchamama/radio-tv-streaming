import { currentLine, dueWords, pace, shownLines } from './reveal'

const lines = [
  { start: 0, end: 10, text: 'eins zwei drei vier' },
  { start: 10, end: 20, text: 'fünf sechs' },
]

it('lets words come out as the audio reaches them', () => {
  expect(dueWords(lines, 0)).toBe(1)
  expect(dueWords(lines, 5)).toBeGreaterThan(1)
  expect(dueWords(lines, 5)).toBeLessThan(4)
  expect(dueWords(lines, 12)).toBe(5)
  expect(dueWords(lines, 60)).toBe(6)
})

it('gives all words when there is no playback to follow', () => {
  expect(dueWords(lines, null)).toBe(6)
})

it('hurries when many words wait, without ever dumping them at once', () => {
  expect(pace(1)).toBe(350)
  expect(pace(20)).toBeLessThan(200)
  expect(pace(1000)).toBe(60)
})

it('cuts the lines at the words shown so far', () => {
  expect(shownLines(lines, 0)).toEqual([])
  expect(shownLines(lines, 5).map((l) => l.text)).toEqual(['eins zwei drei vier', 'fünf'])
})

it('finds the line being heard in a finished transcript', () => {
  expect(currentLine(lines, 3)).toBe(0)
  expect(currentLine(lines, 15)).toBe(1)
  expect(currentLine(lines, -1)).toBe(-1)
})
