import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { TranscriptPanel } from './TranscriptPanel'

const started: string[] = []
vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({ load: async () => 'wasm', close: () => {}, recognize: async () => 'Guten Morgen', recognizeTimed: async () => [] }),
}))
vi.mock('./player-tap', () => ({ TapError: class extends Error {}, canCapture: () => true, playerChunks: async function* () { started.push('player'); yield* [] } }))
vi.mock('../../shared/speech/sources', () => ({
  streamChunks: async function* () { started.push('stream'); yield* [] },
  microphoneChunks: async function* (position: () => number | null) { started.push(`microphone:${position()}`); yield { audio: new Float32Array([0.5]), start: 0, end: 9 }; await new Promise(() => {}) },
  audioDuration: async () => 90,
  fileChunks: async function* () { yield* [] },
}))

const arte = { id: 'arte:1', title: 'Psycho', url: 'https://www.arte.tv/de/videos/1/', live: false, video: true, embed: 'https://www.arte.tv/embeds/de/128784-010-A?autoplay=true' }

beforeEach(() => {
  started.length = 0
  usePrefs.setState({ lang: 'en', model: 'tiny', transcriptSettings: true, translateTo: '' })
})

it('listens through the microphone to what only a frame of its publisher plays, as its sound cannot be read', async () => {
  render(<TranscriptPanel track={arte} />)
  expect(screen.getByText(/microphone listens/i)).toBeInTheDocument()
  expect(screen.queryByLabelText('Audio input')).not.toBeInTheDocument()
  expect(screen.queryByLabelText('Transcription mode')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText('Guten Morgen')).toBeInTheDocument()
  expect(started).toEqual(['microphone:null'])
})
