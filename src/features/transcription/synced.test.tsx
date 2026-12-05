import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { playerElement } from '../../shared/player/element'
import { TranscriptPanel } from './TranscriptPanel'
import type { Delay } from './delay'

vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({ load: async () => 'wasm', recognize: async () => 'Guten Morgen', recognizeTimed: async () => [], close: () => {} }),
}))
let given: Delay | undefined
vi.mock('./player-tap', () => ({
  TapError: class extends Error {},
  canCapture: () => true,
  playerChunks: async function* (element: HTMLAudioElement, signal: AbortSignal, delay?: Delay) {
    given = delay
    const sink = { connect: (to: unknown) => to, disconnect: () => {} }
    const context = { destination: {}, createDelay: () => ({ ...sink, delayTime: { value: 0 } }), createGain: () => ({ ...sink, gain: { value: 1 } }), suspend: async () => {}, resume: async () => {} }
    delay?.attach(context as unknown as AudioContext, sink as unknown as AudioNode, element, signal, false)
    // Heard 20 s ago: the text of the first line comes 8 s after its sound, with 12 s of delay.
    yield { audio: new Float32Array([0.5]), start: 80, end: 89 }
    await new Promise(() => {})
  },
}))
vi.mock('../../shared/speech/sources', () => ({ streamChunks: async function* () {}, microphoneChunks: async function* () {}, audioDuration: () => 0, fileChunks: async function* () {} }))

const live = { id: 'dlf', title: 'Dlf', url: 'https://radio.test/live.mp3', live: true }

beforeEach(() => {
  usePrefs.setState({ lang: 'en', model: 'tiny', syncText: true, syncDelay: 12 })
  given = undefined
  const el = document.createElement('audio')
  Object.defineProperty(el, 'currentTime', { configurable: true, value: 100 })
  playerElement.current = el
})

it('delays a broadcast and lengthens the delay until the text keeps up', async () => {
  render(<TranscriptPanel track={live} />)
  expect(screen.getByRole('checkbox', { name: 'Delay the sound so the text keeps up' })).toBeChecked()
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText(/Sound delayed 22 s/)).toBeInTheDocument()
  expect(usePrefs.getState().syncDelay).toBe(22)
  expect(playerElement.current!.muted).toBe(true)
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
  expect(playerElement.current!.muted).toBe(false)
  expect(screen.queryByText(/Sound delayed/)).not.toBeInTheDocument()
})

it('leaves the sound alone when not asked to delay it', async () => {
  render(<TranscriptPanel track={live} />)
  await userEvent.click(screen.getByRole('checkbox', { name: 'Delay the sound so the text keeps up' }))
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await act(async () => {})
  expect(given).toBeUndefined()
  expect(playerElement.current!.muted).toBe(false)
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})

it('is not offered for a picture, which cannot be delayed with its sound', () => {
  render(<TranscriptPanel track={{ ...live, video: true }} />)
  expect(screen.queryByRole('checkbox', { name: /Delay the sound/ })).not.toBeInTheDocument()
})

it('offers to let the sound come later than the text, by hand, and remembers it', async () => {
  usePrefs.setState({ syncExtra: 0 })
  render(<TranscriptPanel track={live} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText(/Sound delayed 22 s/)).toBeInTheDocument()
  expect(screen.getByText(/The sound starts in \d+ s/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Sound later' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sound later' }))
  expect(await screen.findByText(/Sound delayed 24 s/)).toBeInTheDocument()
  expect(usePrefs.getState()).toMatchObject({ syncExtra: 2, syncDelay: 22 })
  await userEvent.click(screen.getByRole('button', { name: 'Sound sooner' }))
  expect(await screen.findByText(/Sound delayed 23 s/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})

it('makes the transcript larger on demand', async () => {
  usePrefs.setState({ textZoom: 1 })
  Object.defineProperty(playerElement.current!, 'currentTime', { configurable: true, value: 300 })
  render(<TranscriptPanel track={live} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await screen.findByRole('list')
  await userEvent.click(screen.getByRole('button', { name: 'Larger text' }))
  expect(screen.getByRole('list').style.getPropertyValue('--zoom')).toBe('1.2')
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})

it('shows on screen how late the sound is and how late the text arrives', async () => {
  usePrefs.setState({ syncExtra: 0 })
  render(<TranscriptPanel track={live} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  // Heard at second 80, written at 100, with the sound 12 s late: 8 s too late.
  expect(await screen.findByText('Text arrives 8 s after its sound')).toBeInTheDocument()
  expect(screen.getByText(/Sound delayed 22 s/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
  expect(screen.queryByText(/Text arrives/)).not.toBeInTheDocument()
})

it('shows the delay of the text too when the sound is left alone', async () => {
  render(<TranscriptPanel track={live} />)
  await userEvent.click(screen.getByRole('checkbox', { name: 'Delay the sound so the text keeps up' }))
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText('Sound without delay')).toBeInTheDocument()
  expect(await screen.findByText('Text arrives 20 s after its sound')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})

it('folds the settings away while the transcript is shown, keeping the delay in sight', async () => {
  usePrefs.setState({ transcriptSettings: true })
  Object.defineProperty(playerElement.current!, 'currentTime', { configurable: true, value: 300 })
  render(<TranscriptPanel track={live} />)
  expect(screen.queryByRole('button', { name: 'Hide settings' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await screen.findByRole('list')
  await userEvent.click(screen.getByRole('button', { name: 'Hide settings' }))
  for (const name of ['Larger text', 'Sound later', 'Export']) expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  expect(screen.getByText(/Sound delayed/)).toBeInTheDocument()
  expect(screen.getByRole('list').closest('.transcript-bare')).not.toBeNull()
  expect(usePrefs.getState().transcriptSettings).toBe(false)
  await userEvent.click(screen.getByRole('button', { name: 'Show settings' }))
  expect(screen.getByRole('button', { name: 'Larger text' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})
