import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AlarmSection } from '../../features/settings/AlarmSection'
import { useHistory, recordPlayback } from '../history/store'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from '../player/PlayerBar'
import { usePlayer } from '../player/store'
import { AlarmWatch } from './AlarmWatch'
import { isNight } from './night'
import { useAlarm } from './store'

const station = { id: 'dlf', title: 'Deutschlandfunk', url: 'https://radio.test/live.mp3', live: true }
const play = vi.fn(async () => {})
let forget = () => {}

beforeEach(() => {
  usePrefs.setState({ lang: 'en', ticker: false })
  usePlayer.getState().stop()
  useHistory.setState({ entries: [] })
  useAlarm.setState({ alarms: [], ringing: null, awake: true })
  vi.stubGlobal('fetch', vi.fn(async () => Response.json([])))
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:night'), revokeObjectURL: vi.fn() }))
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play)
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
  play.mockClear()
  forget = recordPlayback()
})
afterEach(() => {
  forget()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AlarmWatch />
      <AlarmSection />
      <PlayerBar />
    </QueryClientProvider>,
  )
const arm = (inMs: number) => useAlarm.setState({ alarms: [{ id: 'a', time: '07:00', track: station, enabled: true, repeat: true, next: Date.now() + inMs }] })
const audio = () => document.querySelector('audio')!

it('is offered only while an alarm is on', () => {
  show()
  expect(screen.getByRole('button', { name: 'Start night mode' })).toBeDisabled()
})

it('plays silence at once, in a loop, so the app stays awake behind a locked screen', async () => {
  arm(3_600_000)
  show()
  await userEvent.click(screen.getByRole('button', { name: 'Start night mode' }))
  expect(isNight(usePlayer.getState().track!.url)).toBe(true)
  expect(usePlayer.getState().track!.title).toMatch(/Night mode/)
  expect(audio().src).toBe('blob:night')
  expect(audio().loop).toBe(true)
  expect(play).toHaveBeenCalled()
  expect(useHistory.getState().entries).toEqual([])
  expect(screen.queryByRole('button', { name: /Download|Save with transcript|Share|Favorite/ })).not.toBeInTheDocument()
})

it('changes to the station at the hour, on the very element that was already sounding', async () => {
  arm(60_000)
  show()
  await userEvent.click(screen.getByRole('button', { name: 'Start night mode' }))
  const sleeping = audio()
  play.mockClear()
  // A locked phone may hold timers back; the sound that goes on still tells the time.
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)
  act(() => usePlayer.getState().setTime(7))
  expect(usePlayer.getState().track).toMatchObject({ url: station.url })
  expect(audio()).toBe(sleeping)
  expect(sleeping.loop).toBe(false)
  expect(sleeping.src).toBe(station.url)
  expect(play).toHaveBeenCalled()
})

it('says so when the silence was interrupted, and tries to go on', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  arm(3_600_000)
  show()
  await userEvent.click(screen.getByRole('button', { name: 'Start night mode' }))
  Object.defineProperty(audio(), 'paused', { value: true, configurable: true })
  play.mockClear()
  act(() => usePlayer.setState({ sounding: false }))
  expect(screen.getByText(/Night mode is interrupted/)).toBeInTheDocument()
  await act(() => vi.advanceTimersByTimeAsync(6000))
  expect(play).toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'End night mode' }))
  expect(usePlayer.getState().track).toBeNull()
})
