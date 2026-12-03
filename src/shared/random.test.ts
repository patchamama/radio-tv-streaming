import { randomOf } from './random'

const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

it('picks among the candidates without repeating the current one', () => {
  expect(randomOf(list, 'a', () => 0)?.id).toBe('b')
  expect(randomOf(list, 'a', () => 0.99)?.id).toBe('c')
  expect(randomOf([{ id: 'a' }], 'a', () => 0)?.id).toBe('a')
  expect(randomOf([], undefined)).toBeUndefined()
})
