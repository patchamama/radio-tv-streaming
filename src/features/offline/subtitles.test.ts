import { fileName, highlightSrt, srt } from './subtitles'

const lines = [
  { start: 0.5, end: 2, text: 'Guten Morgen', words: [{ start: 0.5, end: 1, text: 'Guten' }, { start: 1.2, end: 2, text: 'Morgen' }], translation: 'Buenos días' },
  { start: 3661.25, end: 3665, text: 'a < b' },
]

it('writes the lines as SubRip subtitles, translation under each', () => {
  expect(srt(lines)).toBe('1\n00:00:00,500 --> 00:00:02,000\nGuten Morgen\n<i>Buenos días</i>\n\n2\n01:01:01,250 --> 01:01:05,000\na ‹ b\n')
})

it('never lets a line stay over the next one, and gives one without length a moment', () => {
  expect(srt([{ start: 0, end: 5, text: 'a' }, { start: 3, end: 3, text: 'b' }])).toContain('00:00:00,000 --> 00:00:03,000')
  expect(srt([{ start: 3, end: 3, text: 'b' }])).toContain('00:00:03,000 --> 00:00:05,000')
})

it('colours the word being said, one entry per word', () => {
  const out = highlightSrt(lines)
  expect(out).toContain('1\n00:00:00,500 --> 00:00:01,200\n<font color="#ffd400"><b>Guten</b></font> Morgen\n<i>Buenos días</i>')
  expect(out).toContain('2\n00:00:01,200 --> 00:00:02,000\nGuten <font color="#ffd400"><b>Morgen</b></font>')
  // A line without word times stays as it is.
  expect(out).toContain('3\n01:01:01,250 --> 01:01:05,000\na ‹ b')
})

it('makes a file name any system accepts', () => {
  expect(fileName('WDR 5: "Morgen" / Echo?', Date.UTC(2026, 11, 5, 8, 3))).toMatch(/^WDR 5 Morgen Echo 2026-12-05 \d\d\.\d\d$/)
})
