import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { DEFAULT_PROMPT, useLlm } from '../../shared/llm/config'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { VocabularyPage } from './VocabularyPage'

const asked: string[] = []
const again: string[] = []
vi.mock('../../shared/vocabulary/translate', () => ({
  askModel: async (id: string) => (asked.push(id), true),
  retry: async (id: string) => void again.push(id),
  translatePending: async () => {},
  useTranslating: Object.assign(() => null, { setState: () => {} }),
}))

const entry = (id: string, word: string, translation: string, extra: Partial<Entry> = {}): Entry => ({ id, word, lang: 'de', into: 'es', translation, state: 'done', line: `Ja, ${word}`, source: { title: 'Dlf' }, at: 0, updatedAt: 1, ...extra })

beforeEach(() => {
  asked.length = 0
  again.length = 0
  usePrefs.setState({ lang: 'en' })
  useLlm.setState({ kind: 'off', url: '', model: '', prompt: DEFAULT_PROMPT })
  useVocabulary.setState({ study: 'review', pair: ['de', 'es'], words: { a: entry('a', 'Haus', 'casa', { clip: { type: 'audio/mpeg', text: 'Ja, Haus' } }), b: entry('b', 'Hund', 'perro') } })
})

const card = (word: string) => screen.getByRole('button', { name: new RegExp(`^${word}`) })

it('reviews with the meaning hidden until a card is chosen', async () => {
  render(<VocabularyPage />)
  expect(screen.getByRole('button', { name: 'Review' })).toHaveAttribute('aria-pressed', 'true')
  expect(card('Haus')).not.toHaveTextContent('casa')
  expect(screen.queryByRole('textbox', { name: 'Translation' })).not.toBeInTheDocument()
  await userEvent.click(card('Haus'))
  expect(card('Haus')).toHaveTextContent('casa')
  expect(screen.getAllByRole('textbox', { name: 'Translation' })).toHaveLength(1)
})

it('learns with every card unfolded', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Learn' }))
  expect(screen.getAllByRole('textbox', { name: 'Translation' })).toHaveLength(2)
  expect(card('Hund')).toHaveTextContent('perro')
  expect(useVocabulary.getState().study).toBe('learn')
})

it('offers the sound on the card itself, before it is unfolded, and says when there is none', async () => {
  render(<VocabularyPage />)
  expect(screen.getByRole('button', { name: 'Hear it: Haus' })).toBeInTheDocument()
  expect(screen.queryByText('Ja, Haus')).not.toBeInTheDocument()
  await userEvent.click(card('Hund'))
  expect(screen.getByText('This word was kept without its sound.')).toBeInTheDocument()
})

it('translates one card again from its refresh icon', async () => {
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Translate again: Hund' }))
  expect(again).toEqual(['b'])
  expect(screen.queryByRole('button', { name: /Improve all/ })).not.toBeInTheDocument()
})

it('improves one card, or all of them, with the language model', async () => {
  useLlm.setState({ kind: 'openai' })
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Improve with the language model: Hund' }))
  expect(asked).toEqual(['b'])
  asked.length = 0
  await userEvent.click(screen.getByRole('button', { name: 'Improve all cards (2)' }))
  await vi.waitFor(() => expect([...asked].sort()).toEqual(['a', 'b']))
})
