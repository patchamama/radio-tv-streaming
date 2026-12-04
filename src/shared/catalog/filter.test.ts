import { filterSources } from './filter'
import type { Source } from '../types'

const base = { url: 'u', homepage: 'h' }
const sources: Source[] = [
  { ...base, id: 'a', name: 'Deutschlandfunk', kind: 'radio', edition: 'de', category: 'news' },
  { ...base, id: 'b', name: 'DW Top-Thema', kind: 'podcast', edition: 'de', category: 'learning', levels: ['B1'] },
  { ...base, id: 'c', name: 'Radio Reloj', kind: 'radio', edition: 'es-CU', category: 'news' },
]
const ids = (f: Parameters<typeof filterSources>[1]) => filterSources(sources, f).map((s) => s.id)

describe('filterSources', () => {
  it('filters by kind and edition', () => {
    expect(ids({ kinds: ['radio'], edition: 'es-CU' })).toEqual(['c'])
  })
  it('filters by CEFR level', () => {
    expect(ids({ level: 'B1' })).toEqual(['b'])
  })
  it('matches text ignoring case and accents', () => {
    expect(ids({ text: 'dëutschlandFUNK' })).toEqual(['a'])
  })
  it('filters by category', () => {
    expect(ids({ category: 'learning' })).toEqual(['b'])
  })
  it('returns everything with an empty filter', () => {
    expect(ids({})).toEqual(['a', 'b', 'c'])
  })
})

it('offers music whatever language is chosen, and the rest only in its own', () => {
  const base = { kind: 'radio' as const, edition: 'es-CU' as const, url: '', homepage: '' }
  const list = [{ ...base, id: 'jazz', name: 'Jazz', category: 'music' as const }, { ...base, id: 'news', name: 'News', category: 'news' as const }]
  expect(filterSources(list, { edition: 'de' }).map((s) => s.id)).toEqual(['jazz'])
})
