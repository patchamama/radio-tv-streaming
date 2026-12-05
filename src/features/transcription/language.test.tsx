import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { EDITIONS } from '../../shared/types'
import { TranscriptPanel } from './TranscriptPanel'

const asked: string[] = []
vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({ load: async () => 'wasm', close: () => {}, recognize: async (_: unknown, language: string) => {
    asked.push(language)
    return 'ola'
  } }),
}))
vi.mock('./player-tap', () => ({ TapError: class extends Error {}, canCapture: () => false, playerChunks: async function* () {} }))
vi.mock('../../shared/speech/sources', () => ({ streamChunks: async function* () { yield { audio: new Float32Array([0.5]), start: 0, end: 9 }; await new Promise(() => {}) }, microphoneChunks: async function* () {}, audioDuration: () => 0, fileChunks: async function* () {} }))
vi.mock('../../shared/recording/language', () => ({ spokenLanguage: async (t: { id: string }) => t.id }))

const track = (id: string) => ({ id, title: id, url: `https://x.test/${id}.mp3`, live: true })
beforeEach(() => {
  asked.length = 0
  usePrefs.setState({ lang: 'en', model: 'tiny', syncText: false, edition: 'de' })
})

it.each(['en', 'es', 'pt'])('writes a station down in its own language: %s', async (language) => {
  render(<TranscriptPanel track={track(language)} />)
  await vi.waitFor(() => expect(screen.getByRole('combobox', { name: 'Audio language' })).toHaveValue(language))
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await vi.waitFor(() => expect(asked).toEqual([language]))
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})

it('keeps what is chosen by hand', async () => {
  render(<TranscriptPanel track={track('es')} />)
  await vi.waitFor(() => expect(screen.getByRole('combobox', { name: 'Audio language' })).toHaveValue('es'))
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Audio language' }), 'en')
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await vi.waitFor(() => expect(asked).toEqual(['en']))
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})

it('knows Portugal and Brazil', () => {
  expect(EDITIONS).toEqual(expect.arrayContaining(['pt-PT', 'pt-BR']))
})
