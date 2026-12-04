import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AlarmSection } from '../../features/settings/AlarmSection'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { useRecordings } from '../recording/store'
import { AlarmWatch } from './AlarmWatch'
import { isNight } from './night'
import { useAlarm } from './store'

const station = { id: 'dlf', title: 'Deutschlandfunk', url: 'https://radio.test/live.mp3', live: true }
const night = () => isNight(usePlayer.getState().track?.url)
const wait = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000))
const battery = Object.assign(new EventTarget(), { charging: true })
const plug = (charging: boolean) => act(async () => {
  battery.charging = charging
  battery.dispatchEvent(new Event('chargingchange'))
})
const withBattery = () => Object.defineProperty(navigator, 'getBattery', { configurable: true, value: async () => battery })

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  usePrefs.setState({ lang: 'en' })
  usePlayer.getState().stop()
  useRecordings.setState({ items: {} })
  useAlarm.setState({ alarms: [{ id: 'a', time: '07:00', track: station, enabled: true, repeat: true, next: Date.now() + 8 * 3_600_000 }], ringing: null, awake: false, starting: 0, autoCharging: true })
  battery.charging = true
  vi.stubGlobal('fetch', vi.fn(async () => Response.json([])))
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:night'), revokeObjectURL: vi.fn() }))
})
afterEach(() => {
  Reflect.deleteProperty(navigator, 'getBattery')
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('starts night mode for an alarm by itself only while the phone is plugged in', async () => {
  withBattery()
  battery.charging = false
  render(<AlarmWatch />)
  await wait(60)
  expect(night()).toBe(false)
  await plug(true)
  await wait(31)
  expect(night()).toBe(true)
})

it('ends the night mode it started when the phone is unplugged, and may start it again', async () => {
  withBattery()
  render(<AlarmWatch />)
  // The battery answers first; only then is there something to wait for.
  await act(async () => {})
  await wait(31)
  expect(night()).toBe(true)
  await plug(false)
  expect(night()).toBe(false)
  await plug(true)
  await wait(31)
  expect(night()).toBe(true)
})

it('does not start it where the browser cannot tell, nor without an alarm, nor when switched off', async () => {
  render(<AlarmWatch />)
  await wait(60)
  expect(night()).toBe(false)
  withBattery()
  render(<AlarmWatch />)
  act(() => useAlarm.setState({ alarms: [] }))
  await wait(60)
  expect(night()).toBe(false)
})

it('can be switched off in the settings', async () => {
  withBattery()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AlarmWatch />
      <AlarmSection />
    </QueryClientProvider>,
  )
  const option = await screen.findByRole('checkbox', { name: 'Start night mode by itself when the phone is plugged in' })
  expect(option).toBeChecked()
  await userEvent.click(option)
  expect(useAlarm.getState().autoCharging).toBe(false)
  await wait(60)
  expect(night()).toBe(false)
})

it('says so where charging cannot be detected', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AlarmSection />
    </QueryClientProvider>,
  )
  expect(screen.getByText(/does not tell whether it is charging/)).toBeInTheDocument()
})
