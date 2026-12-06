import { askable, crossed, indexOfWord, meaningsFor } from './study'
import { useVocabulary, type Entry } from './store'

const e = (id: string, translation: string | undefined, extra: Partial<Entry> = {}): Entry => ({ id, word: id, lang: 'de', into: 'es', translation, state: 'done', line: id, source: { title: 'x' }, at: 1, updatedAt: 1, ...extra })
const none = () => 0.5

it('asks only for words with a meaning that are not known, with a sound if the sound is wanted, in the category chosen', () => {
  const words = [e('a', 'casa'), e('b', undefined), e('c', 'perro', { known: true }), e('d', 'gato', { categories: ['animals'], clip: { type: 'audio/mpeg', text: 'd' } }), e('x', 'borrada', { deleted: true })]
  expect(askable(words).map((w) => w.id)).toEqual(['a', 'd'])
  expect(askable(words, { known: true }).map((w) => w.id)).toEqual(['a', 'c', 'd'])
  expect(askable(words, { category: 'animals' }).map((w) => w.id)).toEqual(['d'])
  expect(askable(words, { sound: true }).map((w) => w.id)).toEqual(['d'])
})

it('offers the right meaning with up to four others of the same language, none repeated', () => {
  const pool = [e('a', 'casa'), e('b', 'Casa'), e('c', 'perro'), e('d', 'gato'), e('f', 'mesa'), e('g', 'silla'), e('h', 'pan', { into: 'en' })]
  const options = meaningsFor(pool[0], pool, 5, none)
  expect(options).toHaveLength(5)
  expect(options).toContain('casa')
  expect(new Set(options.map((o) => o.toLowerCase())).size).toBe(5)
  expect(options).not.toContain('pan')
  expect(meaningsFor(pool[0], pool.slice(0, 3), 5, none).sort()).toEqual(['casa', 'perro'])
})

it('finds the word in the words of a sound, whatever the punctuation or case', () => {
  expect(indexOfWord([{ text: 'Ich' }, { text: 'Haus,' }], 'haus')).toBe(1)
  expect(indexOfWord([{ text: 'Ich' }], 'Haus')).toBe(-1)
  expect(indexOfWord(undefined, 'Haus')).toBe(-1)
})

it('tells which mark of a word a sound has just gone past', () => {
  expect(crossed(0.9, 1.1, 1, 2)).toEqual(['start'])
  expect(crossed(1.5, 2.1, 1, 2)).toEqual(['end'])
  expect(crossed(0.5, 2.5, 1, 2)).toEqual(['start', 'end'])
  expect(crossed(1.1, 1.2, 1, 2)).toEqual([])
})

describe('categories, known words and deleting several', () => {
  beforeEach(() => useVocabulary.setState({ words: { a: e('a', 'casa'), b: e('b', 'perro') }, categories: [] }))

  it('makes a category once, whatever its case, and puts words in it and takes them out', () => {
    const { addCategory, assign } = useVocabulary.getState()
    addCategory(' Home  ')
    addCategory('home')
    expect(useVocabulary.getState().categories).toEqual(['Home'])
    assign(['a', 'b'], 'Home', true)
    expect(useVocabulary.getState().words.a.categories).toEqual(['Home'])
    assign(['a'], 'Home', false)
    expect(useVocabulary.getState().words.a.categories).toBeUndefined()
    expect(useVocabulary.getState().words.b.categories).toEqual(['Home'])
  })

  it('marks words as known and as not known, and deletes several at once', () => {
    useVocabulary.getState().setKnown(['a', 'b'], true)
    expect(useVocabulary.getState().words.a.known).toBe(true)
    useVocabulary.getState().setKnown(['a'], false)
    expect(useVocabulary.getState().words.a.known).toBeUndefined()
    useVocabulary.getState().removeMany(['a', 'b'])
    expect(useVocabulary.getState().words.a.deleted).toBe(true)
    expect(useVocabulary.getState().words.b.deleted).toBe(true)
  })
})
