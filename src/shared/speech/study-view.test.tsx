import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { SavedTranscript } from '../recording/SavedTranscript'
import { useRecordings } from '../recording/store'
import { useStudyView } from './study-view'

const recording = { id: 's', track: { id: 'dlf', title: 'Deutschlandfunk', url: 'https://x.test/live.mp3', live: true }, at: 0, language: 'de', capture: 'done' as const, text: 'done' as const, seconds: 90, starts: [0], type: 'audio/mpeg', written: 1 }

beforeEach(() => {
  usePrefs.setState({ lang: 'en', transcriptSettings: true, transcriptHidden: false })
  useStudyView.setState({ on: false })
  useRecordings.setState({ items: { s: recording }, lines: { s: [{ start: 3, end: 6, text: 'Das Haus ist groß.' }] }, load: async () => {} })
})

it('takes the transcript to the whole screen, with its vocabulary bar, and leaves it with the button or Escape', async () => {
  const { container } = render(<SavedTranscript id="s" />)
  const card = container.querySelector('.transcript-card')!
  expect(card).not.toHaveClass('transcript-study')
  await userEvent.click(screen.getByRole('button', { name: 'Study view' }))
  expect(screen.getByRole('dialog', { name: 'Transcript in study view' })).toHaveClass('transcript-study')
  expect(screen.getByRole('button', { name: 'Vocabulary' })).toBeInTheDocument()
  expect(document.documentElement).toHaveClass('study-open')
  await userEvent.click(screen.getByRole('button', { name: 'Close the study view' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Study view' }))
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(document.documentElement).not.toHaveClass('study-open')
})
