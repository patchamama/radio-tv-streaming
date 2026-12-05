import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { playerElement } from '../../shared/player/element'
import { useRecordings } from '../../shared/recording/store'
import { TranscriptPanel } from './TranscriptPanel'

vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({ load: async () => 'wasm', recognize: async () => 'Guten Morgen', recognizeTimed: async () => [], close: () => {} }),
}))
// As in Safari: the sound of the player cannot be copied, so it is read from the address.
vi.mock('./player-tap', () => ({ TapError: class extends Error {}, canCapture: () => false, playerChunks: async function* () {} }))
const pushed: number[] = []
const released: number[] = []
vi.mock('./relay', () => ({
  createRelay: (_context: unknown, element: HTMLAudioElement) => {
    element.muted = true
    return { push: (c: { end: number }) => pushed.push(c.end), release: (s: number) => released.push(s), extra: () => {}, quiet: () => {}, heard: () => -1 }
  },
}))
vi.mock('../../shared/speech/sources', () => ({
  streamChunks: async function* (_url: string, _from: number, signal: AbortSignal) {
    yield { audio: new Float32Array([0.5]), bytes: new ArrayBuffer(4), start: 0, end: 10 }
    await new Promise((done) => signal.addEventListener('abort', done))
  },
  microphoneChunks: async function* () {}, audioDuration: () => 0, fileChunks: async function* () {},
}))

const live = { id: 'dlf', title: 'Dlf', url: 'https://radio.test/live.mp3', live: true }

beforeEach(() => {
  usePrefs.setState({ lang: 'en', model: 'tiny', syncText: true })
  pushed.length = released.length = 0
  playerElement.current = document.createElement('audio')
  vi.stubGlobal('AudioContext', class {
    resume = async () => {}
    close = async () => {}
  })
})
afterEach(() => vi.unstubAllGlobals())

it('plays a broadcast late from its own reading where the player cannot be copied', async () => {
  const { unmount } = render(<TranscriptPanel track={live} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText(/Sound paused until its text is ready/)).toBeInTheDocument()
  await vi.waitFor(() => expect(released).toEqual([10]))
  expect(pushed).toEqual([10])
  expect(playerElement.current!.muted).toBe(true)
  // Closing a broadcast that is being written goes on saving it: stop first.
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
  unmount()
  // Nothing may keep saving after the test: it would outlive its page.
  expect(Object.values(useRecordings.getState().items)).toEqual([])
})
