import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { alive } from '../../shared/library/store'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { toCsv } from './export'
import { VocabularyPage } from './VocabularyPage'

const saved: string[] = []
vi.mock('../../shared/save-file', () => ({ saveFile: (name: string) => saved.push(name) }))

const entry = (id: string, word: string, lang: string, into: string, translation: string): Entry => ({ id, word, lang, into, translation, state: 'done', line: `Ja, ${word} hier`, source: { title: 'Dlf', url: 'https://x.test/' }, at: 0, updatedAt: 1 })

beforeEach(() => {
  saved.length = 0
  usePrefs.setState({ lang: 'en' })
  useVocabulary.setState({ study: 'review', pair: ['de', 'es'], words: { a: entry('a', 'Haus', 'de', 'es', 'casa'), b: entry('b', 'perro', 'es', 'de', 'Hund') } })
})

it('shows only one language for learning, and the whole card once chosen', async () => {
  render(<VocabularyPage />)
  expect(screen.getByRole('button', { name: /^Haus/ })).not.toHaveTextContent('casa')
  await userEvent.selectOptions(screen.getByLabelText('Show'), 'es')
  expect(screen.getByRole('button', { name: /^casa/ })).not.toHaveTextContent('Haus')
  expect(screen.getByRole('button', { name: /^perro/ })).not.toHaveTextContent('Hund')
  await userEvent.click(screen.getByRole('button', { name: /^casa/ }))
  expect(screen.getByRole('button', { name: /^casa/ })).toHaveTextContent('Haus')
  expect(screen.getByRole('link', { name: 'Dlf' })).toHaveAttribute('href', 'https://x.test/')
  expect(screen.getByText('Haus', { selector: 'mark' })).toBeInTheDocument()
})

it('lets a translation be corrected and a word be deleted', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: /^Haus/ }))
  const field = screen.getByRole('textbox', { name: 'Translation' })
  await userEvent.clear(field)
  await userEvent.type(field, 'hogar')
  await userEvent.tab()
  expect(useVocabulary.getState().words.a.translation).toBe('hogar')
  await userEvent.click(screen.getByRole('button', { name: 'Delete: Haus' }))
  expect(alive(useVocabulary.getState().words).map((e) => e.word)).toEqual(['perro'])
})

it('downloads the words at any time', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'CSV' }))
  await userEvent.click(screen.getByRole('button', { name: 'JSON' }))
  expect(saved).toEqual(['vocabulary.csv', 'vocabulary.json'])
})

it('writes a table that spreadsheets read safely', () => {
  const [header, row] = toCsv([{ ...entry('c', '=1+1', 'de', 'es', 'a "b", c'), line: 'x' }]).split('\r\n')
  expect(header).toBe('word,language,translation,into,sentence,sentence translation,source,date,frequent translations,english,examples')
  expect(row).toBe(`'=1+1,de,"a ""b"", c",es,x,,Dlf,1970-01-01,,,`)
})
