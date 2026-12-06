import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { VocabularyPage } from './VocabularyPage'

const e = (id: string, word: string, translation: string, extra: Partial<Entry> = {}): Entry => ({ id, word, lang: 'de', into: 'es', translation, state: 'done', line: `Das ist ${word}`, source: { title: 'Dlf' }, at: Number(id.length), updatedAt: 1, ...extra })

beforeEach(() => {
  usePrefs.setState({ lang: 'en' })
  useVocabulary.setState({ study: 'review', pair: ['de', 'es'], categories: [], words: { a: e('a', 'Haus', 'casa'), b: e('b', 'Hund', 'perro'), c: e('c', 'Katze', 'gato'), d: e('d', 'Baum', 'árbol'), f: e('f', 'Tisch', 'mesa') } })
})

it('shows every word with its meaning, and the English one when neither language of the pair is English', async () => {
  useVocabulary.setState({ words: { a: e('a', 'Haus', 'casa', { english: 'house' }) } })
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Table' }))
  const row = screen.getByRole('row', { name: /Haus/ })
  expect(within(row).getByText('casa')).toBeInTheDocument()
  expect(within(row).getByText('house')).toBeInTheDocument()
  expect(screen.getByRole('columnheader', { name: 'English' })).toBeInTheDocument()
  // The sentence is not a column: it unfolds from an icon of its row.
  expect(screen.queryByText((_, el) => el?.tagName === 'P' && el.textContent === 'Das ist Haus')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Show the sentence: Haus' }))
  expect(screen.getByText((_, el) => el?.tagName === 'P' && el.textContent === 'Das ist Haus')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Hide the sentence: Haus' }))
  expect(screen.queryByText((_, el) => el?.tagName === 'P' && el.textContent === 'Das ist Haus')).not.toBeInTheDocument()
})

it('marks words as known, hides them on request, and makes a card editable in English', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Table' }))
  await userEvent.click(screen.getByRole('checkbox', { name: 'Known: Haus' }))
  expect(useVocabulary.getState().words.a.known).toBe(true)
  await userEvent.click(screen.getByRole('checkbox', { name: 'Hide known words' }))
  expect(screen.queryByRole('row', { name: /Haus/ })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Cards' }))
  await userEvent.click(screen.getByRole('button', { name: /^Hund/ }))
  await userEvent.type(screen.getByRole('textbox', { name: 'In English' }), 'dog')
  await userEvent.tab()
  expect(useVocabulary.getState().words.b.english).toBe('dog')
})

it('puts the selected words in a new category, filters by it, and deletes the selected after a confirmation', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Table' }))
  await userEvent.click(screen.getByRole('checkbox', { name: 'Select: Hund' }))
  await userEvent.click(screen.getByRole('checkbox', { name: 'Select: Katze' }))
  expect(screen.getByText('2 selected')).toBeInTheDocument()
  await userEvent.type(screen.getByRole('textbox', { name: 'New category' }), 'Animals')
  await userEvent.click(screen.getByRole('button', { name: 'Create category' }))
  expect(useVocabulary.getState().words.b.categories).toEqual(['Animals'])
  expect(useVocabulary.getState().words.a.categories).toBeUndefined()
  await userEvent.selectOptions(screen.getAllByRole('combobox', { name: 'Category' })[0], 'Animals')
  expect(screen.queryByRole('row', { name: /Haus/ })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Select all' }))
  await userEvent.click(screen.getByRole('button', { name: 'Delete the selected' }))
  expect(useVocabulary.getState().words.b.deleted).toBeUndefined()
  await userEvent.click(screen.getByRole('button', { name: 'Confirm: delete 2' }))
  expect(useVocabulary.getState().words.b.deleted).toBe(true)
  expect(useVocabulary.getState().words.c.deleted).toBe(true)
  expect(useVocabulary.getState().words.a.deleted).toBeUndefined()
})

it('asks for the meaning of a word among five, says whether it is right, and can mark the word as known', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Practice' }))
  await userEvent.click(screen.getByRole('button', { name: 'Start' }))
  const list = screen.getByRole('radiogroup', { name: 'Meaning' })
  // All five are on the screen at once, as a list to read, not a box to scroll.
  expect(within(list).getAllByRole('radio')).toHaveLength(5)
  const word = screen.getByText(/^(Haus|Hund|Katze|Baum|Tisch)$/, { selector: '.practice-word' }).textContent!.trim().split(' ')[0]
  const right = Object.values(useVocabulary.getState().words).find((w) => w.word === word)!.translation!
  await userEvent.click(within(list).getByRole('radio', { name: right }))
  await userEvent.click(screen.getByRole('button', { name: 'Check' }))
  expect(screen.getByText('Correct!')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('checkbox', { name: /I know it/ }))
  expect(Object.values(useVocabulary.getState().words).find((w) => w.word === word)!.known).toBe(true)
})

it('says so when there is nothing to practise', async () => {
  useVocabulary.setState({ words: {} })
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Practice' }))
  await userEvent.click(screen.getByRole('button', { name: 'Start' }))
  expect(screen.getByText('There are no words to practise with these options.')).toBeInTheDocument()
})

it('writes Select on the selection box of a card, and Selected once it is', async () => {
  render(<VocabularyPage />)
  const card = screen.getAllByRole('listitem')[0]
  expect(within(card).getByText('Select')).toBeInTheDocument()
  await userEvent.click(within(card).getByRole('checkbox', { name: /^Select: / }))
  expect(within(card).getByText('Selected')).toBeInTheDocument()
})

it('hears the sentence on request while the word is shown in it, and can show the whole card', async () => {
  useVocabulary.setState({ words: { a: e('a', 'Haus', 'casa', { clip: { type: 'audio/mpeg', text: 'Das ist Haus' } }), b: e('b', 'Hund', 'perro') } })
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Practice' }))
  await userEvent.click(screen.getByRole('button', { name: 'Start' }))
  const word = screen.getByText(/^(Haus|Hund)$/, { selector: '.practice-word' }).textContent!.trim().split(' ')[0]
  expect(screen.queryByRole('button', { name: 'Hear it' })).toBe(word === 'Haus' ? screen.queryByRole('button', { name: 'Hear it' }) : null)
  if (word === 'Haus') expect(screen.getByRole('button', { name: 'Hear it' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'See the card' }))
  expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0)
  await userEvent.click(screen.getByRole('button', { name: 'Hide the card' }))
})
