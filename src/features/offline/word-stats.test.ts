import { countWords } from './word-stats'

const lines = (...texts: string[]) => texts.map((text, i) => ({ start: i * 5, end: i * 5 + 4, text }))
const words = (language: string, ...texts: string[]) => countWords(lines(...texts), language).map((w) => `${w.word}:${w.count}`)

it.each([
  ['de', 'Die Regierung und die Wahl, äh, also die Wahl ist in der Stadt.', ['Wahl:2', 'Regierung:1', 'Stadt:1']],
  ['en', 'The government and the election, you know, is the election of a city.', ['election:2', 'city:1', 'government:1']],
  ['es', 'El gobierno y la elección, pues, es la elección de una ciudad.', ['elección:2', 'ciudad:1', 'gobierno:1']],
  ['pt', 'O governo e a eleição, né, é a eleição de uma cidade.', ['eleição:2', 'cidade:1', 'governo:1']],
])('counts only the words that say something (%s)', (language, text, expected) => {
  expect(words(language, text)).toEqual(expected)
})

it('counts a word however it is written, once per time said, and knows where', () => {
  const [first] = countWords(lines('Wetter heute', 'Das WETTER, das wetter!', '25 000 x'), 'de')
  expect(first).toMatchObject({ word: 'Wetter', count: 3, lines: [0, 1] })
  expect(countWords(lines('25 000 x'), 'de')).toEqual([])
})
