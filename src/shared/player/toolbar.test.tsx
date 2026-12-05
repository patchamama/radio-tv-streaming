import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TranscriptPanel } from '../../features/transcription/TranscriptPanel'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

vi.mock('../speech/engine', () => ({ modelKept: async () => true, createEngine: () => ({ load: () => new Promise(() => {}), close: () => {} }) }))

it('offers to transcribe among the buttons that are always at hand, and opens the options for the text', async () => {
  usePrefs.setState({ lang: 'en', syncText: false })
  usePlayer.setState({ track: { id: 'dlf', title: 'Dlf', url: 'https://x.test/live.mp3', live: true } })
  render(<PlayerBar tools={(track) => <TranscriptPanel key={track.url} track={track} />} />)
  const buttons = screen.getAllByRole('button', { name: 'Transcribe' })
  expect(buttons).toHaveLength(1)
  expect(buttons[0].closest('.toolbar')).not.toBeNull()
  expect(screen.getByRole('button', { name: 'Options' })).toHaveAttribute('aria-expanded', 'false')
  await userEvent.click(buttons[0])
  expect(screen.getByRole('button', { name: 'Options' })).toHaveAttribute('aria-expanded', 'true')
  const stop = screen.getAllByRole('button', { name: 'Stop transcription' }).find((b) => b.closest('.toolbar'))!
  expect(stop).toBeDefined()
  await userEvent.click(stop)
})
