import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { playerElement } from '../../shared/player/element'
import { TranscriptPanel } from './TranscriptPanel'
import { useKeepWriting } from './keep'

vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({ load: async () => 'wasm', close: () => {}, recognize: async () => ({ text: 'eins zwei drei', words: [{ text: 'eins', start: 0, end: 1 }, { text: 'zwei', start: 4, end: 5 }, { text: 'drei', start: 7, end: 8 }] }) }),
}))
vi.mock('./player-tap', () => ({
  TapError: class extends Error {},
  canCapture: () => true,
  playerChunks: async function* () {
    yield { audio: new Float32Array([0.5]), start: 100, end: 109 }
    await new Promise(() => {})
  },
}))
vi.mock('../../shared/speech/sources', () => ({ streamChunks: async function* () {}, microphoneChunks: async function* () {}, audioDuration: () => 0, fileChunks: async function* () {} }))

let now = 104.2
beforeEach(() => {
  useKeepWriting.setState({ wanted: false })
  usePrefs.setState({ lang: 'en', model: 'tiny', syncText: false })
  const el = document.createElement('audio')
  Object.defineProperty(el, 'currentTime', { get: () => now })
  Object.defineProperty(el, 'paused', { get: () => false })
  playerElement.current = el
})

it('shows the whole line of a recording and marks the word being heard', async () => {
  render(<TranscriptPanel track={{ id: 'ep', title: 'Episode', url: 'https://x.test/a.mp3', live: false }} />)
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Audio input' }), 'player')
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  const heard = () => screen.getByRole('list').querySelector('.word[aria-current]')?.textContent
  await vi.waitFor(() => expect(heard()).toBe('zwei'))
  expect(screen.getByRole('list')).toHaveTextContent('eins zwei drei')
  act(() => void (now = 107.5))
  await vi.waitFor(() => expect(heard()).toBe('drei'))
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})

it('no longer asks how much later the sound should come', async () => {
  render(<TranscriptPanel track={{ id: 'dlf', title: 'Dlf', url: 'https://x.test/live.mp3', live: true }} />)
  expect(screen.queryByText(/Extra sound delay/)).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Sound later' })).not.toBeInTheDocument()
})
