import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { SavedTranscript } from '../../shared/recording/SavedTranscript'
import { useRecordings } from '../../shared/recording/store'
import { TranscriptPanel } from './TranscriptPanel'

vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({ load: async () => 'wasm', close: () => {}, recognize: async () => 'Guten Morgen', recognizeTimed: async () => [{ start: 0, end: 9, text: 'Guten Morgen' }] }),
}))
vi.mock('./player-tap', () => ({ TapError: class extends Error {}, canCapture: () => false, playerChunks: async function* () {} }))
vi.mock('../../shared/speech/sources', () => ({ streamChunks: async function* () { yield { audio: new Float32Array([0.5]), start: 0, end: 9 }; await new Promise(() => {}) }, microphoneChunks: async function* () {}, audioDuration: async () => 90, fileChunks: async function* () {} }))

const track = { id: 'dlf', title: 'Dlf', url: 'https://x.test/live.mp3', live: true }

beforeEach(() => {
  usePrefs.setState({ lang: 'en', model: 'tiny', syncText: false, transcriptSettings: true, translateTo: '', transcriptHidden: false })
})

it('hides and shows the text of a transcript from beside the vocabulary button', async () => {
  render(<TranscriptPanel track={track} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText('Guten Morgen')).toBeInTheDocument()
  const bar = document.querySelector('.vocabulary-bar') as HTMLElement
  await userEvent.click(within(bar).getByRole('button', { name: 'Hide transcript' }))
  expect(screen.queryByText('Guten Morgen')).not.toBeInTheDocument()
  expect(usePrefs.getState().transcriptHidden).toBe(true)
  await userEvent.click(within(bar).getByRole('button', { name: 'Show transcript' }))
  expect(screen.getByText('Guten Morgen')).toBeInTheDocument()
})

it('stops the transcription from beside the vocabulary button, and keeps what was written', async () => {
  render(<TranscriptPanel track={track} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await screen.findByText('Guten Morgen')
  const bar = document.querySelector('.vocabulary-bar') as HTMLElement
  await userEvent.click(within(bar).getByRole('button', { name: 'Stop transcription' }))
  expect(screen.getByRole('button', { name: 'Transcribe' })).toBeInTheDocument()
  expect(screen.getByText('Guten Morgen')).toBeInTheDocument()
  expect(within(bar).queryByRole('button', { name: 'Stop transcription' })).not.toBeInTheDocument()
})

it('hides the text of something saved too, and offers to stop saving while it is being kept', async () => {
  const recording = { id: 's', track, language: 'de', capture: 'on' as const, text: 'on' as const, seconds: 9, starts: [0], type: 'audio/mpeg', written: 0, at: 0 }
  useRecordings.setState({ items: { s: recording as never }, lines: { s: [{ start: 0, end: 9, text: 'Guten Morgen' }] }, load: async () => {} })
  render(<SavedTranscript id="s" />)
  const bar = document.querySelector('.vocabulary-bar') as HTMLElement
  expect(within(bar).getByRole('button', { name: 'Stop saving' })).toBeInTheDocument()
  await userEvent.click(within(bar).getByRole('button', { name: 'Hide transcript' }))
  expect(screen.queryByText('Guten Morgen')).not.toBeInTheDocument()
})
