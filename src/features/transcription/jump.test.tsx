import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { usePlayer } from '../../shared/player/store'
import { SavedTranscript } from '../../shared/recording/SavedTranscript'
import { useRecordings } from '../../shared/recording/store'
import { TranscriptPanel } from './TranscriptPanel'

vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({ load: async () => 'wasm', close: () => {}, recognize: async () => 'Guten Morgen', recognizeTimed: async () => [{ start: 60, end: 69, text: 'Guten Morgen' }] }),
}))
vi.mock('./player-tap', () => ({ TapError: class extends Error {}, canCapture: () => false, playerChunks: async function* () {} }))
vi.mock('../../shared/speech/sources', () => ({ streamChunks: async function* () { yield { audio: new Float32Array([0.5]), start: 0, end: 9 } }, microphoneChunks: async function* () {}, audioDuration: async () => 90, fileChunks: async function* () { yield { audio: new Float32Array([0.5]), start: 60, end: 69 } } }))

const episode = { id: 'e', title: 'E', url: 'https://x.test/e.mp3', live: false }
const played = vi.fn()
const real = usePlayer.getState().play
beforeEach(() => {
  played.mockClear()
  usePrefs.setState({ lang: 'en', model: 'tiny', syncText: false, followTranscript: true, transcriptSettings: true, translateTo: '' })
  usePlayer.setState({ play: played })
})
afterAll(() => usePlayer.setState({ play: real }))

it('stops following the last line when a time of the transcript is chosen', async () => {
  render(<TranscriptPanel track={episode} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await userEvent.click(await screen.findByRole('button', { name: '0:00' }, { timeout: 4000 }))
  expect(played).toHaveBeenCalledWith(episode, 0)
  expect(usePrefs.getState().followTranscript).toBe(false)
})

it('does the same in the transcript of something saved', async () => {
  const recording = { id: 's', track: episode, language: 'de', capture: 'done' as const, text: 'done' as const, seconds: 90, bytes: 1, startedAt: 0 }
  useRecordings.setState({ items: { s: recording as never }, lines: { s: [{ start: 60, end: 69, text: 'Guten Morgen' }] }, load: async () => {} })
  render(<SavedTranscript id="s" />)
  await userEvent.click(screen.getByRole('button', { name: '1:00' }))
  expect(played).toHaveBeenCalled()
  expect(usePrefs.getState().followTranscript).toBe(false)
  expect(screen.getByRole('checkbox', { name: 'Follow the last line' })).not.toBeChecked()
})
