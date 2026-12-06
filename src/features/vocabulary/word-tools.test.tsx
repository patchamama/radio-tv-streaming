import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { SECTIONS, useSyncChoice } from '../../shared/vocabulary/secrets-sync'
import { SyncSections } from '../../shared/vocabulary/SyncSections'
import { askable } from '../../shared/vocabulary/study'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { wordRange } from '../../shared/vocabulary/word-sound'
import { VocabularyPage } from './VocabularyPage'

const e = (id: string, word: string, translation: string, extra: Partial<Entry> = {}) =>
  ({ id, word, translation, lang: 'de', into: 'es', state: 'done', line: `Das ist ${word} hier`, lineTranslation: `Esto es ${translation} aquí`, at: 1, updatedAt: 1, source: { title: 'x' }, ...extra }) as unknown as Entry
const timed = { type: 'audio/mpeg', text: 'Das ist Haus hier', words: [{ text: 'Das', start: 0, end: 0.3 }, { text: 'ist', start: 0.3, end: 0.5 }, { text: 'Haus', start: 0.5, end: 1 }, { text: 'hier', start: 1, end: 1.4 }] }

beforeEach(() => {
  usePrefs.setState({ lang: 'en', wordSound: true })
  useVocabulary.setState({ words: { a: e('a', 'Haus', 'casa', { clip: timed, favorite: true }), b: e('b', 'Hund', 'perro') }, categories: [] })
})

it('finds the word inside its sound, with a margin so it is not cut', () => {
  expect(wordRange(e('a', 'Haus', 'casa', { clip: timed }))).toEqual({ start: 0.42, end: 1.12 })
  expect(wordRange(e('b', 'Hund', 'perro'))).toBeNull()
})

it('marks the word and its meaning in the sentence of the table, with a button to hear it', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Table' }))
  await userEvent.click(screen.getByRole('button', { name: 'Show the sentence: Haus' }))
  const row = screen.getByText(/Das ist/).closest('td')!
  expect(within(row).getByText('Haus', { selector: 'mark' })).toBeInTheDocument()
  expect(within(row).getByText('casa', { selector: 'mark' })).toBeInTheDocument()
  expect(within(row).getByRole('button', { name: 'Hear the sentence' })).toBeInTheDocument()
})

it('shows the sound icon after a word that has its times, and only while the option is on', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Table' }))
  expect(screen.getByRole('button', { name: 'Hear the word: Haus' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Hear the word: Hund' })).not.toBeInTheDocument()
  usePrefs.setState({ wordSound: false })
  await userEvent.click(screen.getByRole('button', { name: 'Cards' }))
  expect(screen.queryByRole('button', { name: /Hear the word/ })).not.toBeInTheDocument()
})

it('marks favourites from a card, filters by them and asks only about them', async () => {
  render(<VocabularyPage />)
  expect(screen.getAllByRole('listitem').length).toBeGreaterThan(1)
  await userEvent.click(screen.getByRole('button', { name: 'Favourite word: Hund' }))
  expect(useVocabulary.getState().words.b.favorite).toBe(true)
  await userEvent.click(screen.getByRole('button', { name: 'Remove from favourites: Hund' }))
  expect(useVocabulary.getState().words.b.favorite).toBeUndefined()
  await userEvent.click(screen.getByRole('checkbox', { name: 'Favourites only' }))
  expect(screen.queryByText('Hund')).not.toBeInTheDocument()
  expect(screen.getByText('Haus')).toBeInTheDocument()
  const all = Object.values(useVocabulary.getState().words)
  expect(askable(all, { favorite: true }).map((x) => x.word)).toEqual(['Haus'])
})

it('changes the word of a card into a phrase and keeps the sentence unless another is chosen', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getAllByRole('button', { name: /Touch/ })[0])
  await userEvent.click(screen.getByRole('button', { name: 'Edit the word' }))
  const form = screen.getByRole('form', { name: 'Edit the word or phrase' })
  const input = within(form).getByLabelText('Word or phrase')
  await userEvent.clear(input)
  await userEvent.type(input, 'Das ist Haus hier')
  await userEvent.click(within(form).getByRole('button', { name: 'Save changes' }))
  const changed = Object.values(useVocabulary.getState().words).find((x) => x.word === 'Das ist Haus hier')!
  expect(changed.state === 'waiting' || changed.state === 'done' || changed.state === 'failed').toBe(true)
  // The sentence it had is kept: no other was chosen.
  expect(changed.line).toBe('Das ist Haus hier')
  expect(changed.translation).toBeUndefined()
})

it('chooses which parts of the settings are synced, all by default', async () => {
  useSyncChoice.setState({ enabled: [...SECTIONS] })
  render(<SyncSections />)
  expect(screen.getAllByRole('checkbox').every((c) => (c as HTMLInputElement).checked)).toBe(true)
  await userEvent.click(screen.getByRole('checkbox', { name: /App settings/ }))
  expect(useSyncChoice.getState().enabled).toEqual(['keys', 'llm', 'vocabulary'])
})

it('keeps a separable verb as its two parts, marks both and looks for the sound of the first', async () => {
  const { useVocabulary: store } = await import('../../shared/vocabulary/store')
  store.setState({ words: {} })
  const id = store.getState().add({ word: 'rufe', lang: 'de', line: 'Ich rufe dich morgen an.', source: { title: 'x' } })
  expect(store.getState().words[id!].word).toBe('rufe...an')
  const { Marked } = await import('./Marked')
  const { container } = render(<Marked line="Ich rufe dich morgen an." word="rufe...an" />)
  expect([...container.querySelectorAll('mark')].map((m) => m.textContent)).toEqual(['rufe', 'an'])
  const { indexOfWord } = await import('../../shared/vocabulary/study')
  expect(indexOfWord([{ text: 'Ich' }, { text: 'rufe' }], 'rufe...an')).toBe(1)
})
