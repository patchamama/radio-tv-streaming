import { act, render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { RecordActions } from './RecordActions'
import { SavedTranscript } from './SavedTranscript'
import { useRecordings, type Recording } from './store'

const track = { id: 'dlf', title: 'Dlf', url: 'https://radio.test/live.mp3', live: true }
const recording = (patch: Partial<Recording> = {}): Recording => ({ id: 'r', track, at: Date.now(), language: 'de', seconds: 0, starts: [], type: 'audio/mpeg', capture: 'on', text: 'on', written: 0, ...patch })

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-01-01T10:00:00Z'))
  usePrefs.setState({ lang: 'en' })
})
afterEach(() => {
  useRecordings.setState({ items: {}, lines: {} })
  vi.useRealTimers()
})

it('counts the time of a broadcast being saved, second by second', () => {
  useRecordings.setState({ items: { r: recording() } })
  render(<RecordActions track={track} />)
  expect(screen.getByRole('timer')).toHaveTextContent('0:00')
  act(() => void vi.advanceTimersByTime(65_000))
  expect(screen.getByRole('timer')).toHaveTextContent('1:05')
  act(() => void vi.advanceTimersByTime(4_000_000))
  expect(screen.getByRole('timer')).toHaveTextContent('1:00:00')
})

it('shows it beside the text too, and takes it away once saving ends', () => {
  useRecordings.setState({ items: { r: recording() }, lines: { r: [] } })
  render(<SavedTranscript id="r" />)
  act(() => void vi.advanceTimersByTime(12_000))
  expect(screen.getByRole('timer')).toHaveTextContent('0:12')
  act(() => useRecordings.setState({ items: { r: recording({ capture: 'done', seconds: 12 }) } }))
  expect(screen.queryByRole('timer')).not.toBeInTheDocument()
})

it('for a file shows how much of its sound is saved, not the time passed', () => {
  useRecordings.setState({ items: { r: recording({ track: { ...track, live: false }, seconds: 84 }) } })
  render(<RecordActions track={{ ...track, live: false }} />)
  act(() => void vi.advanceTimersByTime(30_000))
  expect(screen.getByRole('timer')).toHaveTextContent('1:24')
})
