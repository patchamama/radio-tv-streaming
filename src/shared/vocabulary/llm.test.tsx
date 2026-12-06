import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { VocabularySection } from '../../features/settings/VocabularySection'
import { VocabularyPage } from '../../features/vocabulary/VocabularyPage'
import { usePrefs } from '../i18n/prefs'
import { alive } from '../library/store'
import { DEFAULT_PROMPT, useLlm } from '../llm/config'
import { useSecrets } from '../secrets'
import { useVocabulary } from './store'
import { translatePending } from './translate'

let fail = ''
const asked: string[] = []
vi.mock('../llm/card', () => ({
  askCard: async (_c: unknown, key: string, a: { word: string }) => {
    if (fail) throw new Error(fail)
    asked.push(`${key}:${a.word}`)
    return { translation: 'casa', sentence: 'La casa.', frequent: ['casa', 'hogar', 'vivienda'], english: 'house', examples: [{ text: 'Mein Haus', translation: 'Mi casa' }] }
  },
}))
vi.mock('../speech/translator', () => ({ createTranslator: () => ({ load: async () => {}, translate: async (text: string) => `local:${text}`, close: () => {} }) }))

beforeEach(() => {
  fail = ''
  asked.length = 0
  usePrefs.setState({ lang: 'en' })
  useVocabulary.setState({ words: {}, pair: ['de', 'es'] })
  useLlm.setState({ kind: 'openai', url: '', model: '', prompt: DEFAULT_PROMPT })
  useSecrets.setState({ accounts: [{ id: '1', platform: 'openai', label: 'x', fields: { key: 'k' } }] })
})

const add = () => useVocabulary.getState().add({ word: 'Haus', lang: 'de', line: 'Das Haus', source: { title: 'Dlf' } })!

it('fills the card with what the language model answers, and shows it', async () => {
  add()
  await translatePending()
  expect(alive(useVocabulary.getState().words)[0]).toMatchObject({ translation: 'casa', lineTranslation: 'La casa.', state: 'done', details: { english: 'house', frequent: ['casa', 'hogar', 'vivienda'] } })
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: /^Haus/ }))
  expect(Array.from(screen.getByRole('list', { name: 'Most frequent translations' }).children, (c) => c.textContent)).toEqual(['casa', 'hogar', 'vivienda'])
  expect(screen.getByText('house')).toBeInTheDocument()
  expect(screen.getByText('Mi casa')).toBeInTheDocument()
})

it.each([['the model refuses', 'HTTP 401', true], ['the vault is locked', '', false]])('translates on the device and says why when %s', async (_n, error, unlocked) => {
  fail = error
  if (!unlocked) useSecrets.setState({ accounts: null })
  add()
  await translatePending()
  const [entry] = alive(useVocabulary.getState().words)
  expect(entry).toMatchObject({ translation: 'local:Haus', state: 'done' })
  expect(entry.problem).toBe(unlocked ? 'HTTP 401' : 'locked')
  expect(entry.details).toBeUndefined()
})

it('asks the model later for a word already kept', async () => {
  useLlm.setState({ kind: 'off' })
  add()
  await translatePending()
  expect(asked).toEqual([])
  useLlm.setState({ kind: 'openai' })
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: /^Haus/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Improve with the language model: Haus' }))
  await vi.waitFor(() => expect(alive(useVocabulary.getState().words)[0].details?.english).toBe('house'))
  expect(asked).toEqual(['k:Haus'])
})

it('lets the model and its prompt be chosen in the settings', async () => {
  useLlm.setState({ kind: 'off' })
  render(<VocabularySection />)
  expect(screen.queryByLabelText('Prompt')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Show the model options' }))
  await userEvent.selectOptions(screen.getByLabelText('Service'), 'compatible')
  await userEvent.type(screen.getByLabelText('Server address'), 'http://localhost:11434/v1')
  await userEvent.clear(screen.getByLabelText('Prompt'))
  await userEvent.type(screen.getByLabelText('Prompt'), 'Hi')
  expect(useLlm.getState()).toMatchObject({ kind: 'compatible', url: 'http://localhost:11434/v1', prompt: 'Hi' })
  await userEvent.click(screen.getByRole('button', { name: 'Restore the prompt' }))
  expect(useLlm.getState().prompt).toBe(DEFAULT_PROMPT)
})
