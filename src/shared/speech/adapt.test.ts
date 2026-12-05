import { createWatch, smallerModel } from './adapt'

it('says a model cannot keep up after three slow pieces among the last ones', () => {
  const slow = createWatch()
  // The first piece also pays for warming up.
  expect(slow(30, 10)).toBe(false)
  expect([slow(12, 10), slow(2, 10), slow(9, 10)]).toEqual([false, false, false])
  expect(slow(11, 10)).toBe(true)
})

it('forgives a slow moment now and then, and starts over after saying so', () => {
  const slow = createWatch()
  slow(1, 10)
  for (let i = 0; i < 4; i++) expect([slow(15, 10), slow(2, 10), slow(2, 10), slow(2, 10), slow(2, 10)]).not.toContain(true)
  slow(15, 10)
  slow(15, 10)
  expect(slow(15, 10)).toBe(true)
  expect([slow(15, 10), slow(15, 10)]).toEqual([false, false])
})

it('knows the next smaller model', () => {
  expect(smallerModel('small')).toBe('base')
  expect(smallerModel('base')).toBe('tiny')
  expect(smallerModel('tiny')).toBeNull()
})
