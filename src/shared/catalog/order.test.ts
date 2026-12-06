import { arrange, useOrder } from './order'
import type { Source } from '../types'

const s = (id: string) => ({ id, name: id, kind: 'radio', edition: 'de', category: 'news', url: 'https://x.test', homepage: 'https://x.test', cors: true }) as Source
const ids = (list: Source[]) => list.map((x) => x.id)
const all = ['a', 'b', 'c', 'd'].map(s)

beforeEach(() => useOrder.setState({ ids: [], moving: false }))

it('puts favourites first, then the order chosen, then the catalog order', () => {
  expect(ids(arrange(all, new Set(['c']), []))).toEqual(['c', 'a', 'b', 'd'])
  expect(ids(arrange(all, new Set(), ['d', 'b']))).toEqual(['d', 'b', 'a', 'c'])
  expect(ids(arrange(all, new Set(['b', 'c']), ['c', 'd']))).toEqual(['c', 'b', 'd', 'a'])
})

it('moves a card one place earlier or later within its group, and keeps what was chosen for cards not on screen', () => {
  useOrder.setState({ ids: ['z'] })
  useOrder.getState().move('c', -1, ['a', 'b', 'c', 'd'])
  expect(useOrder.getState().ids).toEqual(['a', 'c', 'b', 'd', 'z'])
  useOrder.getState().move('a', 1, ['a', 'c', 'b', 'd'])
  expect(ids(arrange(all, new Set(), useOrder.getState().ids))).toEqual(['c', 'a', 'b', 'd'])
})

it('does not move past either end', () => {
  useOrder.getState().move('a', -1, ['a', 'b'])
  useOrder.getState().move('b', 1, ['a', 'b'])
  expect(useOrder.getState().ids).toEqual([])
})
