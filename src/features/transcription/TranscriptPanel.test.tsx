import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { playerElement } from '../../shared/player/element'
import { TranscriptPanel } from './TranscriptPanel'

const close = vi.fn()
let said = 'Guten Morgen'
vi.mock('./engine', () => ({
  createEngine: () => ({ load: async () => 'wasm', recognize: async () => said, recognizeTimed: async () => [{ start: 1, end: 2, text: 'Alles' }], close }),
}))
vi.mock('./full', async (original) => ({ ...(await original<object>()), downloadAudio: async () => new Uint8Array(1) }))
const tapped = vi.fn()
vi.mock('./player-tap', () => ({
  TapError: class extends Error {},
  canCapture: (element: object) => 'captureStream' in element,
  playerChunks: async function* () {
    tapped()
    yield* []
  },
}))
vi.mock('./sources', () => ({
  streamChunks: async function* () {
    yield { audio: new Float32Array([0.5]), start: 0, end: 10 }
  },
  microphoneChunks: async function* () {},
  audioDuration: () => 10,
  fileChunks: async function* () {
    yield { audio: new Float32Array([0.5]), start: 0, end: 10 }
  },
}))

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
  expect(screen.getAllByRole('combobox')).toHaveLength(3)
})
