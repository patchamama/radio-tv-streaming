import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { playerElement } from '../../shared/player/element'
import { usePlayer } from '../../shared/player/store'
import { useRecordings } from '../../shared/recording/store'
import { TranscriptPanel } from './TranscriptPanel'
import { useKeepWriting } from './keep'

vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({ load: async () => 'wasm', recognize: async () => 'Guten Morgen', recognizeTimed: async () => [], close: () => {} }),
}))
vi.mock('./player-tap', () => ({ TapError: class extends Error {}, canCapture: () => true, playerChunks: async function* () { await new Promise(() => {}); yield } }))
vi.mock('../../shared/speech/sources', () => ({ streamChunks: async function* () {}, microphoneChunks: async function* () {}, audioDuration: () => 0, fileChunks: async function* () {} }))

const one = { id: 'dlf', title: 'Dlf', url: 'https://radio.test/one.mp3', live: true }
const two = { id: 'wdr', title: 'WDR', url: 'https://radio.test/two.mp3', live: true }
const record = vi.fn(() => 'id')

const tune = (track: typeof one) => act(() => void usePlayer.setState({ track, sounding: false }))
const sound = () => act(async () => void usePlayer.setState({ sounding: true }))

beforeEach(() => {
  record.mockClear()
  useKeepWriting.setState({ wanted: false })
  useRecordings.setState({ items: {}, start: record })
  usePrefs.setState({ lang: 'en', model: 'tiny', syncText: false })
  playerElement.current = document.createElement('audio')
})

it('goes on writing when another station is chosen, without saving the one left behind', async () => {
  tune(one)
  const view = render(<TranscriptPanel key={one.url} track={one} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  tune(two)
  view.rerender(<TranscriptPanel key={two.url} track={two} />)
  expect(screen.getByRole('button', { name: 'Transcribe' })).toBeInTheDocument()
  await sound()
  expect(await screen.findByRole('button', { name: 'Stop transcription' })).toBeInTheDocument()
  expect(record).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
})

it('does not start by itself after being stopped, or after the player was closed', async () => {
  tune(one)
  const view = render(<TranscriptPanel key={one.url} track={one} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
  expect(useKeepWriting.getState().wanted).toBe(false)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  act(() => void usePlayer.setState({ track: null }))
  view.unmount()
  expect(useKeepWriting.getState().wanted).toBe(false)
})
