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
})

it('is not offered for a picture, which cannot be delayed with its sound', () => {
  render(<TranscriptPanel track={{ ...live, video: true }} />)
  expect(screen.queryByRole('checkbox', { name: /Delay the sound/ })).not.toBeInTheDocument()
})
