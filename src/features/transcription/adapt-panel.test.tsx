import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { playerElement } from '../../shared/player/element'
import { useRecordings } from '../../shared/recording/store'
import { TranscriptPanel } from './TranscriptPanel'

let now = 0
const loaded: string[] = []
vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => {
    let repo = ''
    return {
      load: async (asked: string) => {
        loaded.push((repo = asked))
        return 'wasm'
      },
      // The larger model needs 12 s for each second of sound; the smaller one hardly any.
      recognize: async () => {
        now += repo.includes('whisper-base') ? 12_000 : 100
        return repo.includes('whisper-base') ? 'langsam' : 'schnell'
      },
      close: () => {},
    }
  },
}))
vi.mock('./player-tap', () => ({ TapError: class extends Error {}, canCapture: () => false, playerChunks: async function* () {} }))
vi.mock('../../shared/speech/sources', () => ({
  streamChunks: async function* () {
    for (let i = 0; i < 8; i++) {
      await new Promise((r) => setTimeout(r, 5))
      yield { audio: new Float32Array(16_000).fill(0.5), start: i, end: i + 1 }
    }
    await new Promise(() => {})
  },
  microphoneChunks: async function* () {}, audioDuration: () => 0, fileChunks: async function* () {},
}))

beforeEach(() => {
  now = 0
  loaded.length = 0
  usePrefs.setState({ lang: 'en', model: 'base', syncText: false })
  useRecordings.setState({ start: () => '' })
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  playerElement.current = document.createElement('audio')
})
afterEach(() => vi.restoreAllMocks())

it('changes to the smaller model when the chosen one keeps falling behind, and keeps writing', async () => {
  render(<TranscriptPanel track={{ id: 'a', title: 'A', url: 'https://x.test/live.mp3', live: true }} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText(/Whisper base is too slow here: changed to Whisper tiny/)).toBeInTheDocument()
  expect(usePrefs.getState().model).toBe('tiny')
  expect(loaded).toEqual(['onnx-community/whisper-base_timestamped', 'onnx-community/whisper-tiny_timestamped'])
  // The words come out one by one.
  await vi.waitFor(() => expect(screen.getByRole('list')).toHaveTextContent(/langsam.*schnell/), { timeout: 8000 })
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})
