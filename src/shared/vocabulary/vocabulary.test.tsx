import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { SavedTranscript } from '../recording/SavedTranscript'
import { useRecordings } from '../recording/store'
import { alive } from '../library/store'
import { useVocabulary, usePicking } from './store'
import { cleanWord, targetOf } from './words'

let fail = false
const made: string[] = []
vi.mock('../speech/translator', () => ({
  createTranslator: (from: string, to: string) => ({
    load: async () => { if (fail) throw new Error('no network') },
    translate: async (text: string) => (made.push(`${from}>${to}`), `${to}:${text}`),
    close: () => {},
  }),
}))

const recording = { id: 's', track: { id: 'dlf', title: 'Deutschlandfunk', url: 'https://x.test/live.mp3', live: true }, at: 0, language: 'de', capture: 'done' as const, text: 'done' as const, seconds: 90, starts: [0], type: 'audio/mpeg', written: 1 }
const lines = [{ start: 3, end: 6, text: 'Das Haus, ist groß.' }]

beforeEach(() => {
  fail = false
  made.length = 0
  usePrefs.setState({ lang: 'en', transcriptSettings: true })
  useVocabulary.setState({ words: {}, pair: ['de', 'es'] })
  usePicking.setState({ on: false })
  useRecordings.setState({ items: { s: recording }, lines: { s: lines }, load: async () => {} })
})

it.each([['de', 'es'], ['es', 'de'], ['en', 'es'], ['pt', 'es']])('translates a word heard in %s into %s with the pair German and Spanish', (heard, into) => {
  expect(targetOf(heard, ['de', 'es'])).toBe(into)
})

it('takes a word without the marks around it', () => {
  expect(cleanWord(' „Haus“, ')).toBe('Haus')
  expect(cleanWord('...')).toBe('')
})

it('adds a clicked word of the transcript, translated, with its sentence and where it came from', async () => {
  render(<SavedTranscript id="s" />)
  await userEvent.click(screen.getByRole('button', { name: 'Vocabulary' }))
  await userEvent.click(screen.getByText('Haus,'))
  await vi.waitFor(() => expect(alive(useVocabulary.getState().words)[0]).toMatchObject({
    word: 'Haus', lang: 'de', into: 'es', translation: 'es:Haus', state: 'done', line: 'Das Haus, ist groß.', lineTranslation: 'es:Das Haus, ist groß.', start: 3, source: { title: 'Deutschlandfunk', channel: 'dlf' },
  }))
  expect(screen.getByText('Haus → es:Haus')).toBeInTheDocument()
})

it('adds nothing on a click while the vocabulary mode is off', async () => {
  render(<SavedTranscript id="s" />)
  await userEvent.click(screen.getByText('Das Haus, ist groß.'))
  expect(alive(useVocabulary.getState().words)).toEqual([])
})

it('offers to add what is selected in the transcript', async () => {
  render(<SavedTranscript id="s" />)
  await userEvent.click(screen.getByRole('button', { name: 'Vocabulary' }))
  const word = screen.getByText('groß.')
  act(() => {
    const range = document.createRange()
    range.setStart(screen.getByText('ist').firstChild!, 0)
    range.setEnd(word.firstChild!, 4)
    window.getSelection()!.removeAllRanges()
    window.getSelection()!.addRange(range)
    document.dispatchEvent(new Event('selectionchange'))
  })
  await userEvent.click(screen.getByRole('button', { name: 'Add “ist groß”' }))
  await vi.waitFor(() => expect(alive(useVocabulary.getState().words)[0]).toMatchObject({ word: 'ist groß', translation: 'es:ist groß' }))
})

it('keeps a word that could not be translated, to try again', async () => {
  fail = true
  useVocabulary.getState().add({ word: 'Haus', lang: 'de', line: 'Das Haus', source: { title: 'x' } })
  const { translatePending, retry } = await import('./translate')
  await translatePending()
  const [entry] = alive(useVocabulary.getState().words)
  expect(entry.state).toBe('failed')
  fail = false
  await retry(entry.id)
  expect(alive(useVocabulary.getState().words)[0]).toMatchObject({ state: 'done', translation: 'es:Haus' })
})

it('still translates after being asked when nothing was waiting', async () => {
  const { translatePending, forgetEnglishTries } = await import('./translate')
  forgetEnglishTries()
  await translatePending()
  useVocabulary.getState().add({ word: 'Baum', lang: 'de', line: 'Ein Baum', source: { title: 'x' } })
  await translatePending()
  expect(alive(useVocabulary.getState().words)[0]).toMatchObject({ translation: 'es:Baum', state: 'done' })
})

it('shows the vocabulary section only once there is a word', async () => {
  vi.stubGlobal('fetch', async () => new Response('[]'))
  render(<App />)
  expect(screen.queryByRole('link', { name: 'Vocabulary' })).not.toBeInTheDocument()
  act(() => void useVocabulary.getState().add({ word: 'Haus', lang: 'de', line: 'Das Haus', source: { title: 'x' } }))
  expect(await screen.findByRole('link', { name: 'Vocabulary' })).toBeInTheDocument()
  vi.unstubAllGlobals()
})

it('also puts a word into English on the device when neither language of the pair is English, once', async () => {
  const { translatePending, forgetEnglishTries } = await import('./translate')
  forgetEnglishTries()
  useVocabulary.getState().add({ word: 'Haus', lang: 'de', line: 'Das Haus', source: { title: 'Dlf' } })
  await translatePending()
  await vi.waitFor(() => expect(alive(useVocabulary.getState().words)[0]).toMatchObject({ translation: 'es:Haus', english: 'en:Haus' }))
  expect(made).toContain('de>en')
  await translatePending()
  made.length = 0
  await translatePending()
  expect(made).toEqual([])
})

it('does not translate into English a pair that already has English', async () => {
  const { translatePending, forgetEnglishTries } = await import('./translate')
  forgetEnglishTries()
  useVocabulary.setState({ pair: ['de', 'en'] })
  useVocabulary.getState().add({ word: 'Katze', lang: 'de', line: 'Die Katze', source: { title: 'Dlf' } })
  await translatePending()
  expect(alive(useVocabulary.getState().words)[0].english).toBeUndefined()
})
