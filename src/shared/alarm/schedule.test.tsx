import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AlarmSection } from '../../features/settings/AlarmSection'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { useRecordings } from '../recording/store'
import { AlarmWatch } from './AlarmWatch'
import { isNight, nightTrack } from './night'
import { useAlarm, type Alarm } from './store'

const station = { id: 'dlf', title: 'Deutschlandfunk', url: 'https://radio.test/live.mp3', live: true }
const sources = [
  { id: 'dlf', name: 'Deutschlandfunk', kind: 'radio', edition: 'de', category: 'news', url: station.url },
  { id: 'ard', name: 'Das Erste', kind: 'tv', edition: 'de', category: 'news', url: 'https://tv.test/live.m3u8' },
]
const real = useRecordings.getState().start
const start = vi.fn((..._: Parameters<typeof real>) => 'r')

beforeEach(() => {
  usePrefs.setState({ lang: 'en', edition: 'de', ticker: false, recordMinutes: 60 })
  usePlayer.getState().stop()
  useAlarm.setState({ alarms: [], ringing: null, awake: true, starting: 0 })
  useRecordings.setState({ items: {}, failed: {}, start })
  start.mockClear()
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(sources)))
})
afterEach(() => {
  useRecordings.setState({ start: real })
  vi.unstubAllGlobals()
})

const planned = (patch: Partial<Alarm> = {}): Alarm => ({ id: 'a', time: '07:00', track: station, enabled: true, repeat: false, next: Date.now(), minutes: 30, ...patch })

it('schedules a recording of a station or channel at a time of the day', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AlarmSection />
    </QueryClientProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Schedule a recording' }))
  const row = screen.getByRole('group', { name: 'Scheduled recording 1' })
  expect(within(row).getByRole('combobox', { name: 'For how long' })).toHaveValue('60')
  expect(within(row).getByRole('checkbox', { name: 'Keep it for the following days' })).not.toBeChecked()
  await within(row).findByRole('option', { name: /Das Erste/ })
  await userEvent.selectOptions(within(row).getByRole('combobox', { name: 'What to record' }), 'dlf')
  await userEvent.selectOptions(within(row).getByRole('combobox', { name: 'For how long' }), '30')
  await userEvent.click(within(row).getByRole('checkbox', { name: 'Scheduled' }))
  expect(useAlarm.getState().alarms[0]).toMatchObject({ minutes: 30, enabled: true, repeat: false, track: { url: station.url } })
  expect(screen.queryByRole('group', { name: 'Alarm 1' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Start night mode' })).toBeEnabled()
})

it('starts saving with its transcript at the hour, without sounding', async () => {
  useAlarm.setState({ alarms: [planned()] })
  usePlayer.getState().play(nightTrack('Night mode'), 0)
  act(() => useAlarm.getState().tick(Date.now()))
  await waitFor(() => expect(start).toHaveBeenCalledWith(station, 'de', 1800))
  expect(isNight(usePlayer.getState().track?.url)).toBe(true)
  expect(useAlarm.getState().ringing).toBeNull()
  expect(useAlarm.getState().alarms[0].enabled).toBe(false)
})

it('records what is left when the app wakes up late, and nothing once the time is over', async () => {
  useAlarm.setState({ alarms: [planned({ next: Date.now() - 20 * 60_000 }), planned({ id: 'b', next: Date.now() - 40 * 60_000, track: { ...station, url: 'https://other.test/a.mp3' } })] })
  const now = useAlarm.getState().alarms[0].next! + 20 * 60_000
  act(() => useAlarm.getState().tick(now))
  await waitFor(() => expect(start).toHaveBeenCalled())
  expect(start.mock.calls).toEqual([[station, 'de', 600]])
})

it('keeps night mode on while something is being saved or written, and ends it afterwards', async () => {
  const recording = { id: 'r', track: station, at: Date.now(), language: 'de', seconds: 0, starts: [], type: 'audio/mpeg', written: 0 }
  useAlarm.setState({ alarms: [planned({ next: Date.now() + 3_600_000 })] })
  usePlayer.getState().play(nightTrack('Night mode'), 0)
  render(<AlarmWatch />)
  act(() => {
    useRecordings.setState({ items: { r: { ...recording, capture: 'on', text: 'on' } } })
    useAlarm.setState({ alarms: [] })
  })
  expect(usePlayer.getState().track).not.toBeNull()
  act(() => useRecordings.setState({ items: { r: { ...recording, capture: 'done', text: 'on' } } }))
  expect(usePlayer.getState().track).not.toBeNull()
  act(() => useRecordings.setState({ items: { r: { ...recording, capture: 'done', text: 'done' } } }))
  expect(usePlayer.getState().track).toBeNull()
})
