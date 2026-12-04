import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { RecordingTimer } from '../../shared/recording/RecordingTimer'
import { useRecordings } from '../../shared/recording/store'
import { TranscriptionSection } from './TranscriptionSection'

const track = { id: 'dlf', title: 'Dlf', url: 'https://radio.test/live.mp3', live: true }

beforeEach(() => {
  usePrefs.setState({ lang: 'en', model: 'base', recordMinutes: 60 })
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})))
})
afterEach(async () => {
  for (const id of Object.keys(useRecordings.getState().items)) await useRecordings.getState().remove(id)
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('chooses the model that writes the text', async () => {
  render(<TranscriptionSection />)
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Transcription model' }), 'tiny')
  expect(usePrefs.getState().model).toBe('tiny')
})

it('sets how long a broadcast may be recorded, one hour unless changed', async () => {
  render(<TranscriptionSection />)
  const longest = screen.getByRole('combobox', { name: 'Longest recording of a broadcast' })
  expect(longest).toHaveValue('60')
  await userEvent.selectOptions(longest, '120')
  expect(usePrefs.getState().recordMinutes).toBe(120)
  const id = useRecordings.getState().start(track, 'de')
  expect(useRecordings.getState().items[id].limit).toBe(7200)
})

it('keeps the length a recording was started with, also on its timer', () => {
  vi.useFakeTimers()
  usePrefs.setState({ recordMinutes: 15 })
  const id = useRecordings.getState().start(track, 'de')
  usePrefs.setState({ recordMinutes: 240 })
  render(<RecordingTimer recording={useRecordings.getState().items[id]} />)
  act(() => void vi.advanceTimersByTime(3_600_000))
  expect(screen.getByRole('timer')).toHaveTextContent('15:00')
})
