import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { TranscriptPanel } from './TranscriptPanel'

const close = vi.fn()
vi.mock('./engine', () => ({ createEngine: () => ({ load: async () => 'wasm', recognize: async () => 'Guten Morgen', close }) }))
vi.mock('./sources', () => ({
  streamChunks: async function* () {
    yield { audio: new Float32Array([0.5]), start: 0, end: 10 }
  },
  microphoneChunks: async function* () {},
}))

it('transcribes on demand and shows timed lines', async () => {
  usePrefs.setState({ lang: 'en', model: 'tiny' })
  render(<TranscriptPanel track={{ id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: false }} />)
  expect(screen.queryByText('Guten Morgen')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  expect(await screen.findByText('Guten Morgen')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '0:00' })).toBeInTheDocument()
})
