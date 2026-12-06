import type { Entry } from '../../shared/vocabulary/store'
import { tableRows, toDelimited } from './table-export'

const e = (extra: Partial<Entry>): Entry => ({ id: 'a', word: 'Haus', lang: 'de', into: 'es', translation: 'casa', state: 'done', line: 'Das Haus, ist alt', source: { title: 'x' }, at: 1, updatedAt: 1, ...extra })

it('writes the word, meaning, English, categories, known mark and the sentence of every row', () => {
  const rows = tableRows([e({ english: 'house', categories: ['Home', 'Places'], known: true, lineTranslation: 'La casa es vieja' })])
  expect(rows[0]).toEqual(['word', 'language', 'meaning', 'into', 'english', 'categories', 'known', 'sentence', 'sentence translation'])
  expect(rows[1]).toEqual(['Haus', 'de', 'casa', 'es', 'house', 'Home; Places', 'yes', 'Das Haus, ist alt', 'La casa es vieja'])
})

it('quotes what holds the separator and guards what a spreadsheet would run as a formula', () => {
  const rows = [['a', 'b'], ['x,y', '=SUM(1)'], ['say "hi"', 'line\nbreak']]
  expect(toDelimited(rows, ',')).toBe('a,b\r\n"x,y",\'=SUM(1)\r\nsay "hi"'.replace('say "hi"', '"say ""hi"""') + ',"line\nbreak"')
  expect(toDelimited([['x,y', 'z']], '\t')).toBe('x,y\tz')
})
