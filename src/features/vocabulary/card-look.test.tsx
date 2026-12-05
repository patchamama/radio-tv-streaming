import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { VocabularyPage } from './VocabularyPage'

const entry: Entry = { id: 'a', word: 'Häuser', lang: 'de', into: 'es', translation: 'casas', state: 'done', line: 'Die Häuser sind alt', lineTranslation: 'Las casas son viejas', source: { title: 'Dlf' }, at: 0, updatedAt: 1, details: { frequent: ['casas', 'hogares'], english: 'houses', examples: [{ text: 'Viele Häuser', translation: 'Muchas casas' }] } }

beforeEach(() => {
  usePrefs.setState({ lang: 'en' })
  useVocabulary.setState({ study: 'review', pair: ['de', 'es'], words: { a: entry } })
})

it('tells the languages of a card and, while folded, that touching it shows the meaning', async () => {
  render(<VocabularyPage />)
  const [card] = screen.getAllByRole('listitem')
  expect(within(card).getByLabelText('Deutsch to Español')).toHaveTextContent('DEES')
  expect(within(card).getByText('Touch to see the meaning')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /^Häuser/ }))
  expect(within(card).queryByText('Touch to see the meaning')).not.toBeInTheDocument()
})

it('sets the unfolded card out in named parts', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: /^Häuser/ }))
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['In this sentence', 'Most frequent translations', 'In English', 'Examples'])
  expect(within(screen.getByRole('list', { name: 'Most frequent translations' })).getAllByRole('listitem').map((i) => i.textContent)).toEqual(['casas', 'hogares'])
  expect(screen.getByText('Häuser', { selector: '.word-quote mark' })).toBeInTheDocument()
})
