import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { TranscriptPanel } from './TranscriptPanel'

const close = vi.fn()
vi.mock('./engine', () => ({
  createEngine: () => ({ load: async () => 'wasm', recognize: async () => 'Guten Morgen', recognizeTimed: async () => [{ start: 1, end: 2, text: 'Alles' }], close }),
}))
vi.mock('./full', async (original) => ({ ...(await original<object>()), downloadAudio: async () => new Uint8Array(1) }))
vi.mock('./player-tap', () => ({
  TapError: class extends Error {},
  playerChunks: async function* () {},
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
