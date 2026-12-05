import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { alive } from '../../shared/library/store'
import { DEFAULT_PROMPT, useLlm } from '../../shared/llm/config'
import { useRecordings, type Recording } from '../../shared/recording/store'
import { useVocabulary } from '../../shared/vocabulary/store'
import { VocabularyPage } from './VocabularyPage'

const cuts: string[] = []
vi.mock('../../shared/speech/translator', () => ({ createTranslator: () => ({ load: async () => {}, translate: async (t: string) => `es:${t}`, close: () => {} }) }))
vi.mock('../../shared/vocabulary/clips', async (original) => ({
  ...(await original<object>()),
  pieceOfRecording: (r: { id: string }) => async (line: { start: number }) => (cuts.push(`${r.id}@${line.start}`), { blob: new Blob(['x'], { type: 'audio/mpeg' }), from: line.start }),
}))

const recording = (id: string, at: number, language = 'de') => ({ id, at, language, track: { id: 'dlf', title: `Dlf ${id}`, url: 'https://x.test/live.mp3', live: true }, capture: 'done', text: 'done', seconds: 90, starts: [0], type: 'audio/mpeg', written: 1 }) as Recording
const line = (start: number, text: string) => ({ start, end: start + 3, text, words: text.split(' ').map((w, i) => ({ text: w, start: start + i * 0.5, end: start + i * 0.5 + 0.4 })) })

beforeEach(() => {
  cuts.length = 0
  usePrefs.setState({ lang: 'en' })
  useLlm.setState({ kind: 'off', url: '', model: '', prompt: DEFAULT_PROMPT })
  useVocabulary.setState({ words: {}, pair: ['de', 'es'], study: 'review' })
  useRecordings.setState({
    items: { old: recording('old', 1), new: recording('new', 2), en: recording('en', 3, 'en') },
    lines: { old: [line(5, 'Mein Haus ist alt')], new: [line(1, 'Das Rathaus brennt'), line(7, 'Ein haus, sofort')], en: [line(2, 'Haus music')] },
  })
  vi.stubGlobal('caches', { open: async () => ({ put: async () => {}, match: async () => undefined, delete: async () => true }) })
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => {}
})

const search = async (word: string) => {
  await userEvent.type(screen.getByRole('textbox', { name: 'Word to add' }), word)
  await userEvent.click(screen.getByRole('button', { name: 'Look it up' }))
  await screen.findByRole('button', { name: 'Save word' })
}
const kept = () => alive(useVocabulary.getState().words)

it('always ends the cards with an empty one', () => {
  render(<VocabularyPage />)
  expect(screen.getByRole('textbox', { name: 'Word to add' })).toHaveValue('')
  expect(screen.getByRole('button', { name: 'Look it up' })).toBeDisabled()
})

it('finds the word in a saved transcript of its language and shows it with its translation', async () => {
  render(<VocabularyPage />)
  await search('Haus')
  expect(screen.getByText('Ein haus, sofort')).toBeInTheDocument()
  expect(screen.getByText('Dlf new, sentence 1 of 2')).toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: 'Translation' })).toHaveValue('es:Haus')
  expect(screen.getByText('es:Ein haus, sofort')).toBeInTheDocument()
  expect(kept()).toEqual([])
  await userEvent.click(screen.getByRole('button', { name: 'Another sentence' }))
  expect(await screen.findByText('Mein Haus ist alt')).toBeInTheDocument()
})

it('saves it with sentence and sound, as if picked while listening, and starts another empty card', async () => {
  render(<VocabularyPage />)
  await search('Haus')
  const field = screen.getByRole('textbox', { name: 'Translation' })
  await userEvent.clear(field)
  await userEvent.type(field, 'casa')
  await userEvent.click(screen.getByRole('button', { name: 'Save word' }))
  await vi.waitFor(() => expect(kept()[0]?.clip).toBeDefined())
  expect(kept()[0]).toMatchObject({ word: 'Haus', translation: 'casa', line: 'Ein haus, sofort', lineTranslation: 'es:Ein haus, sofort', start: 7, state: 'done', source: { title: 'Dlf new' } })
  expect(cuts.at(-1)).toBe('new@7')
  expect(screen.getByRole('textbox', { name: 'Word to add' })).toHaveValue('')
  expect(screen.queryByRole('button', { name: 'Save word' })).not.toBeInTheDocument()
})

it('saves a word no transcript has, saying so', async () => {
  render(<VocabularyPage />)
  await search('Zebra')
  expect(screen.getByText('It appears in no saved transcript: it will be saved without sentence or sound.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Save word' }))
  expect(kept()[0]).toMatchObject({ word: 'Zebra', line: 'Zebra', translation: 'es:Zebra', source: { title: 'Added by hand' } })
  expect(cuts).toEqual([])
})

it('keeps the sentence of a word already saved when no transcript has it now', async () => {
  useVocabulary.getState().add({ word: 'Zebra', lang: 'de', line: 'Das Zebra läuft', source: { title: 'Dlf' } })
  useVocabulary.getState().change('de:es:zebra', { translation: 'cebra', state: 'done' })
  render(<VocabularyPage />)
  await search('Zebra')
  await userEvent.click(screen.getByRole('button', { name: 'Save word' }))
  expect(kept()).toHaveLength(1)
  expect(kept()[0]).toMatchObject({ line: 'Das Zebra läuft', translation: 'es:Zebra' })
})
