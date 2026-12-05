import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { TranscriptPanel } from './TranscriptPanel'
import { useKeepWriting } from './keep'

const loaded: string[] = []
let fail = false
vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({ load: async (repo: string) => (loaded.push(repo), 'wasm'), close: () => {}, recognize: async () => 'Guten Morgen' }),
}))
vi.mock('../../shared/speech/translator', () => ({
  createTranslator: (from: string, to: string) => ({
    load: async () => { if (fail) throw new Error('no network') },
    translate: async (text: string) => `${from}>${to}: ${text}`,
    close: () => {},
  }),
}))
vi.mock('./player-tap', () => ({ TapError: class extends Error {}, canCapture: () => false, playerChunks: async function* () {} }))
vi.mock('../../shared/speech/sources', () => ({ streamChunks: async function* () { yield { audio: new Float32Array([0.5]), start: 0, end: 9 }; await new Promise(() => {}) }, microphoneChunks: async function* () {}, audioDuration: () => 0, fileChunks: async function* () {} }))

const track = { id: 'dlf', title: 'Dlf', url: 'https://x.test/live.mp3', live: true }
beforeEach(() => {
  loaded.length = 0
  fail = false
  useKeepWriting.setState({ wanted: false })
  usePrefs.setState({ lang: 'en', model: 'base', syncText: false, edition: 'de', translateTo: '' })
})

const start = async () => userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
const stop = async () => userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))

it('puts the translation under each line, written with a lighter model, when one is asked for', async () => {
  render(<TranscriptPanel track={track} />)
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Translate into' }), 'es')
  await start()
  const translation = await screen.findByText('de>es: Guten Morgen')
  expect(translation).toHaveClass('translation')
  expect(loaded).toEqual(['onnx-community/whisper-tiny_timestamped'])
  // The chosen model is not changed for good.
  expect(usePrefs.getState()).toMatchObject({ model: 'base', translateTo: 'es' })
  await stop()
})

it('writes without translation as before, with the chosen model', async () => {
  render(<TranscriptPanel track={track} />)
  await start()
  await vi.waitFor(() => expect(screen.getByRole('list')).toHaveTextContent('Guten Morgen'), { timeout: 4000 })
  expect(screen.getByRole('list').querySelector('.translation')).toBeNull()
  expect(loaded).toEqual(['onnx-community/whisper-base_timestamped'])
  await stop()
})

it('goes on writing when the translator cannot be loaded, and says so', async () => {
  fail = true
  usePrefs.setState({ translateTo: 'en' })
  render(<TranscriptPanel track={track} />)
  await start()
  expect(await screen.findByText('The translation is not available: only the transcript is written.')).toBeInTheDocument()
  await vi.waitFor(() => expect(screen.getByRole('list')).toHaveTextContent('Guten Morgen'), { timeout: 4000 })
  await stop()
})
