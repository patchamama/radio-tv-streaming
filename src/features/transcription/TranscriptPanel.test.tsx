import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { playerElement } from '../../shared/player/element'
import { usePlayer } from '../../shared/player/store'
import { ToolbarSlot } from '../../shared/player/toolbar'
import { useRecordings } from '../../shared/recording/store'
import { TranscriptPanel } from './TranscriptPanel'

const close = vi.fn()
let said = 'Guten Morgen'
vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({ load: async () => 'wasm', recognize: async () => said, recognizeTimed: async () => [{ start: 1, end: 2, text: 'Alles' }], close }),
}))
vi.mock('./full', async (original) => ({ ...(await original<object>()), downloadAudio: async () => new Uint8Array(1) }))
const tapped = vi.fn()
let heard: { audio: Float32Array; start: number; end: number }[] = []
vi.mock('./player-tap', () => ({
  TapError: class extends Error {},
  canCapture: (element: object) => 'captureStream' in element,
  playerChunks: async function* () {
    tapped()
    yield* heard
  },
}))
vi.mock('../../shared/speech/sources', () => ({
  streamChunks: async function* () {
    yield { audio: new Float32Array([0.5]), start: 0, end: 10 }
  },
  microphoneChunks: async function* () {},
  audioDuration: () => 10,
  fileChunks: async function* () {
    yield { audio: new Float32Array([0.5]), start: 0, end: 10 }
  },
}))

// Saving in the background would outlive these tests and their page: only that it is asked for matters here.
beforeEach(() => useRecordings.setState({ start: () => '' }))

it('transcribes on demand and shows timed lines', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny' })
  render(<TranscriptPanel track={{ id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: false }} />)
  expect(screen.queryByText('Guten Morgen')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText('Guten Morgen')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '0:00' })).toBeInTheDocument()
})

it('transcribes the whole file and shows it when ready', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny' })
  render(<TranscriptPanel track={{ id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: false }} />)
  await userEvent.selectOptions(screen.getByLabelText('Transcription mode'), 'full')
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText('Alles')).toBeInTheDocument()
  expect(screen.getByText('Transcript ready')).toBeInTheDocument()
})

it('reads the address first where the browser cannot capture the player, as Safari', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny' })
  playerElement.current = document.createElement('audio')
  tapped.mockClear()
  render(<TranscriptPanel track={{ id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: false }} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText('Guten Morgen')).toBeInTheDocument()
  expect(tapped).not.toHaveBeenCalled()
  playerElement.current = null
})

it('brings the words out one by one and keeps the line being written in view', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny' })
  said = 'eins zwei drei'
  const scrolled = vi.fn()
  HTMLElement.prototype.scrollTo = scrolled
  render(<TranscriptPanel track={{ id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: false }} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText('eins')).toBeInTheDocument()
  expect(screen.queryByText('eins zwei drei')).not.toBeInTheDocument()
  expect(await screen.findByText('eins zwei drei', {}, { timeout: 3000 })).toBeInTheDocument()
  expect(screen.getByRole('listitem')).toHaveAttribute('aria-current', 'true')
  expect(scrolled).toHaveBeenCalled()
  said = 'Guten Morgen'
})

it('marks and follows the line being heard in a whole transcript', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny' })
  playerElement.current = Object.defineProperty(document.createElement('audio'), 'currentTime', { value: 1.5 })
  render(<TranscriptPanel track={{ id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: false }} />)
  await userEvent.selectOptions(screen.getByLabelText('Transcription mode'), 'full')
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await screen.findByText('Alles')
  await vi.waitFor(() => expect(screen.getByRole('listitem')).toHaveAttribute('aria-current', 'true'))
  playerElement.current = null
})

it('puts the choices away while it is writing, leaving the room to the text', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny' })
  render(<TranscriptPanel track={{ id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: false }} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await screen.findByRole('button', { name: 'Stop transcription' })
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
  expect(screen.getAllByRole('combobox')).toHaveLength(5)
})

// In a player the button at hand is only a small icon: the text keeps one that says what it does.
it('offers a stop button in words inside the transcript of a player', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny' })
  const tools = document.body.appendChild(document.createElement('div'))
  render(
    <ToolbarSlot value={{ element: tools, open: () => {} }}>
      <TranscriptPanel track={{ id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: false }} />
    </ToolbarSlot>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  const stop = await screen.findByText('Stop transcription', { selector: '.transcript-head button' })
  await userEvent.click(stop)
  expect(screen.queryByText('Stop transcription', { selector: '.transcript-head button' })).not.toBeInTheDocument()
  tools.remove()
})

const radio = { id: 'r', title: 'R', url: 'https://x.test/live.mp3', live: true }

it('goes back in a live radio by replaying what was kept, and returns to the live sound', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny' })
  const played = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  URL.createObjectURL = vi.fn(() => 'blob:back')
  URL.revokeObjectURL = vi.fn()
  const live = document.createElement('audio')
  playerElement.current = live
  render(<TranscriptPanel track={radio} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await screen.findByText('Guten Morgen')
  expect(screen.queryByRole('button', { name: 'Back to live' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: '0:00' }))
  expect(URL.createObjectURL).toHaveBeenCalled()
  expect(played).toHaveBeenCalled()
  expect(live.muted).toBe(true)
  await userEvent.click(screen.getByRole('button', { name: 'Back to live' }))
  expect(live.muted).toBe(false)
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:back')
  expect(screen.queryByRole('button', { name: 'Back to live' })).not.toBeInTheDocument()
  playerElement.current = null
  vi.restoreAllMocks()
})

it('goes back in live television inside the window the channel offers', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny' })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  const video = document.createElement('video')
  Object.defineProperty(video, 'currentTime', { value: 95, writable: true })
  Object.defineProperty(video, 'seekable', { value: { length: 1, start: () => 0, end: () => 100 } })
  Object.assign(video, { captureStream: () => ({}) })
  playerElement.current = video
  heard = [{ audio: new Float32Array([0.5]), start: 60, end: 70 }]
  render(<TranscriptPanel track={{ ...radio, video: true }} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await userEvent.click(await screen.findByRole('button', { name: '1:00' }))
  expect(video.currentTime).toBe(60)
  expect(video.muted).toBe(false)
  await userEvent.click(screen.getByRole('button', { name: 'Back to live' }))
  expect(video.currentTime).toBe(97)
  heard = []
  playerElement.current = null
  vi.restoreAllMocks()
})

it('follows the last line only while that is chosen', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny', followTranscript: true })
  const scrolled = vi.fn()
  HTMLElement.prototype.scrollTo = scrolled
  render(<TranscriptPanel track={{ id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: false }} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await screen.findByText('Guten Morgen', {}, { timeout: 3000 })
  expect(scrolled).toHaveBeenCalled()
  await userEvent.click(screen.getByRole('checkbox', { name: 'Follow the last line' }))
  expect(usePrefs.getState().followTranscript).toBe(false)
  scrolled.mockClear()
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  await screen.findByText('Guten Morgen', {}, { timeout: 3000 })
  expect(scrolled).not.toHaveBeenCalled()
  usePrefs.setState({ followTranscript: true })
})

it('goes on saving a broadcast with its text when it is paused', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny' })
  const start = vi.fn(() => 'r1')
  const real = useRecordings.getState().start
  useRecordings.setState({ start })
  const track = { id: 'dlf', title: 'Dlf', url: 'https://radio.test/live.mp3', live: true }
  usePlayer.setState({ track, sounding: true })
  render(<TranscriptPanel track={track} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(start).not.toHaveBeenCalled()
  act(() => usePlayer.setState({ sounding: false }))
  expect(start).toHaveBeenCalledWith(track, 'de')
  useRecordings.setState({ start: real })
})

it('lets the model be chosen here, and folds the choices away on demand, before writing too', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny', transcriptSettings: true })
  render(<TranscriptPanel track={{ id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: false }} />)
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Transcription model' }), 'base')
  expect(usePrefs.getState().model).toBe('base')
  await userEvent.click(screen.getByRole('button', { name: 'Hide settings' }))
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Transcribe' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Show settings' }))
  expect(screen.getByRole('combobox', { name: 'Audio language' })).toBeInTheDocument()
})
