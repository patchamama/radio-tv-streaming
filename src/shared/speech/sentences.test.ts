import { sentences } from './sentences'

it.each([
  ['Das ist gut. Er kommt morgen! Wirklich?', ['Das ist gut.', 'Er kommt morgen!', 'Wirklich?']],
  ['Die Wahl ist am 3. Oktober. Dann sehen wir.', ['Die Wahl ist am 3. Oktober.', 'Dann sehen wir.']],
  ['Dr. Müller sagt z. B. nichts. Es bleibt so.', ['Dr. Müller sagt z. B. nichts.', 'Es bleibt so.']],
  ['El Sr. López llegó... ¿Y ahora? Nada', ['El Sr. López llegó...', '¿Y ahora?', 'Nada']],
  ['bei 25,30 Prozent ist es', ['bei 25,30 Prozent ist es']],
  ['  ', []],
])('splits %j into its sentences', (text, expected) => {
  expect(sentences(text)).toEqual(expected)
})
