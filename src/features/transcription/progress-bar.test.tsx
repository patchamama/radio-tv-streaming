import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { TranscriptPanel } from './TranscriptPanel'

vi.mock('../../shared/speech/engine', () => ({
  modelKept: async () => false,
  createEngine: () => ({
    load: (_repo: string, tell: (percent: number) => void) => {
      tell(40)
      return new Promise(() => {})
    },
    close: () => {},
  }),
}))

it('shows the download of the model as a bar', async () => {
  usePrefs.setState({ lang: 'en' })
  render(<TranscriptPanel track={{ id: 'dlf', title: 'Dlf', url: 'https://radio.test/live.mp3', live: true }} />)
  await userEvent.click(screen.getByRole('button', { name: 'Transcribe' }))
  const bar = await screen.findByRole('progressbar', { name: /Downloading the model/ })
  expect(bar).toHaveAttribute('value', '0.4')
  expect(screen.getByText('40%')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Stop transcription' }))
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
})
