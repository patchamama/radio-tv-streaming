// @vitest-environment node
import { choose, likeness } from './quality'

it('measures how alike two texts are, word by word, whatever their punctuation', () => {
  expect(likeness('Guten Morgen, Berlin!', 'guten morgen berlin')).toBe(1)
  expect(likeness('Guten Morgen Berlin heute', 'Guten Abend Berlin')).toBe(0.5)
  expect(likeness('Guten Morgen', 'ja ja ja ja ja ja')).toBe(0)
})

it('chooses the best text among the models fast enough, and the quicker one when hardly worse', () => {
  const r = (speed: number, text: string) => ({ speed, text, device: 'wasm' })
  const full = 'a b c d e f g h i j k l m n o p q r s t'
  expect(choose({ tiny: r(9, 'a b c d e'), base: r(4, full), small: r(0.5, full) }, ['tiny', 'base', 'small'])).toBe('base')
  expect(choose({ tiny: r(9, full), base: r(4, full) }, ['tiny', 'base'])).toBe('tiny')
  expect(choose({ tiny: r(1.1, 'a'), base: r(0.4, full) }, ['tiny', 'base'])).toBe('tiny')
  expect(choose({}, ['tiny'])).toBeNull()
})
