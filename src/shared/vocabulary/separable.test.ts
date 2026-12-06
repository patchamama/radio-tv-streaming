import { firstPart, joinSeparable, spokenForm } from './separable'

it('joins the first part of a separable verb with the particle that ends its clause', () => {
  expect(joinSeparable('rufe', 'Ich rufe dich morgen an.', 'de')).toBe('rufe...an')
  expect(joinSeparable('Rufe', 'Rufe mich bitte zurück!', 'de')).toBe('Rufe...zurück')
  expect(joinSeparable('steht', 'Er steht jeden Morgen früh auf', 'de')).toBe('steht...auf')
  expect(joinSeparable('fahren', 'Wir fahren morgen, wenn es klappt, ab.', 'de')).toBe('fahren...ab')
})

it('leaves a word alone when no particle follows, when it is not at the verb place, or when it is not German', () => {
  expect(joinSeparable('rufe', 'Ich rufe laut nach Hause.', 'de')).toBe('rufe')
  expect(joinSeparable('Haus', 'Das große schöne Haus ist an', 'de')).toBe('Haus')
  expect(joinSeparable('rufe', 'I call you up an', 'en')).toBe('rufe')
  expect(joinSeparable('rufe an', 'Ich rufe an.', 'de')).toBe('rufe an')
  expect(joinSeparable('an', 'Ich rufe an.', 'de')).toBe('an')
  expect(joinSeparable('Schule', 'Ich gehe zur Schule zu', 'de')).toBe('Schule')
})

it('gives the parts of the word for the sound and the two together for translating', () => {
  expect(firstPart('rufe...an')).toBe('rufe')
  expect(firstPart('Haus')).toBe('Haus')
  expect(spokenForm('rufe...an')).toBe('rufe an')
})
