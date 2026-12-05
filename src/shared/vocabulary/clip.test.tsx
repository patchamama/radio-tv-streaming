import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { VocabularyPage } from '../../features/vocabulary/VocabularyPage'
import { usePrefs } from '../i18n/prefs'
import { alive } from '../library/store'
import { SavedTranscript } from '../recording/SavedTranscript'
import { useRecordings } from '../recording/store'
import { usePicking, useVocabulary } from './store'

const kept = new Map<string, Response>()
const cuts: [number, number][] = []
const saved: string[] = []
vi.mock('../speech/translator', () => ({ createTranslator: () => ({ load: async () => {}, translate: async (t: string) => t, close: () => {} }) }))
vi.mock('../recording/files', async (original) => ({ ...(await original<object>()), recordedSound: async () => new Blob(['all']) }))
vi.mock('./cut', () => ({ cutSound: async (_s: Blob, from: number, to: number) => (cuts.push([from, to]), { blob: new Blob(['piece'], { type: 'audio/mpeg' }), from: from }) }))
vi.mock('../save-file', () => ({ saveFile: (name: string) => saved.push(name) }))

const line = { start: 3, end: 6, text: 'Das Haus', words: [{ text: 'Das', start: 3, end: 4 }, { text: 'Haus', start: 4, end: 5 }] }
const recording = { id: 's', track: { id: 'dlf', title: 'Dlf', url: 'https://x.test/live.mp3', live: true }, at: 0, language: 'de', capture: 'done' as const, text: 'done' as const, seconds: 90, starts: [0], type: 'audio/mpeg', written: 1 }

beforeEach(() => {
  kept.clear()
  cuts.length = 0
  saved.length = 0
  usePrefs.setState({ lang: 'en', transcriptSettings: true })
  useVocabulary.setState({ words: {}, pair: ['de', 'es'] })
  usePicking.setState({ on: true })
  useRecordings.setState({ items: { s: recording }, lines: { s: [line] }, load: async () => {} })
  vi.stubGlobal('caches', { open: async () => ({ put: async (url: string, r: Response) => void kept.set(url, r), match: async (url: string) => kept.get(url)?.clone(), delete: async (url: string) => kept.delete(url) }) })
  URL.createObjectURL = () => 'blob:clip'
  URL.revokeObjectURL = () => {}
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    this.currentTime = 1.5
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const pick = async () => {
  const view = render(<SavedTranscript id="s" />)
  await userEvent.click(screen.getByText('Haus'))
  await vi.waitFor(() => expect(alive(useVocabulary.getState().words)[0].clip).toBeDefined())
  view.unmount()
}

it('keeps the piece of sound the word was said in, with the times of its words', async () => {
  await pick()
  expect(cuts).toEqual([[2.8, 6.2]])
  const [entry] = alive(useVocabulary.getState().words)
  expect(entry.clip).toMatchObject({ type: 'audio/mpeg', words: [{ text: 'Das', start: expect.closeTo(0.2) }, { text: 'Haus', start: expect.closeTo(1.2) }] })
  expect(kept.size).toBe(1)
})

it('plays it from the card with the word being said highlighted, and downloads it', async () => {
  await pick()
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: /^Haus/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Hear it: Haus' }))
  await vi.waitFor(() => expect(document.querySelector('[aria-current="true"]')).toHaveTextContent('Haus'))
  await userEvent.click(screen.getByRole('button', { name: 'Download the sound: Haus' }))
  await vi.waitFor(() => expect(saved).toEqual(['Haus.mp3']))
})

it('lets the sound go with the word', async () => {
  await pick()
  useVocabulary.getState().remove(alive(useVocabulary.getState().words)[0].id)
  await vi.waitFor(() => expect(kept.size).toBe(0))
})
