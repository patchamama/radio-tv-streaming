import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AlarmSection } from '../../features/settings/AlarmSection'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { useRecordings } from '../recording/store'
import { AlarmWatch } from './AlarmWatch'
import { isNight, nightTrack } from './night'
import { useAlarm } from './store'

const station = { id: 'dlf', title: 'Deutschlandfunk', url: 'https://radio.test/live.mp3', live: true }
const night = () => isNight(usePlayer.getState().track?.url)
const wait = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000))
const battery = Object.assign(new EventTarget(), { charging: true, level: 0.8 })
const plug = (charging: boolean) => act(async () => {
  battery.charging = charging
  battery.dispatchEvent(new Event('chargingchange'))
})
const drain = (level: number) => act(async () => {
  battery.level = level
  battery.dispatchEvent(new Event('levelchange'))
})
const withBattery = () => Object.defineProperty(navigator, 'getBattery', { configurable: true, value: async () => battery })

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  usePrefs.setState({ lang: 'en' })
  usePlayer.getState().stop()
  useRecordings.setState({ items: {} })
  useAlarm.setState({ alarms: [{ id: 'a', time: '07:00', track: station, enabled: true, repeat: true, next: Date.now() + 8 * 3_600_000 }], ringing: null, awake: false, starting: 0, autoCharging: true })
  battery.charging = true
  battery.level = 0.8
  useAlarm.setState({ saveBattery: true, drained: null })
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

const startByHand = () => act(async () => usePlayer.getState().play(nightTrack('Night'), 0))

it('ends night mode, however it was started, once the battery runs low, and says why', async () => {
  withBattery()
  battery.charging = false
  render(<AlarmWatch />)
  await act(async () => {})
  await startByHand()
  expect(night()).toBe(true)
  await drain(0.2)
  expect(night()).toBe(false)
  expect(screen.getByRole('alert')).toHaveTextContent(/Battery low \(20 %\): night mode ended/)
  await plug(true)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  await wait(31)
  expect(night()).toBe(true)
})

it('leaves night mode alone on a low battery when told not to save it', async () => {
  withBattery()
  battery.charging = false
  useAlarm.setState({ saveBattery: false })
  render(<AlarmWatch />)
  await act(async () => {})
  await startByHand()
  await drain(0.1)
  expect(night()).toBe(true)
})

it('starts it while plugged in for a transcript still being written, until unplugged', async () => {
  withBattery()
  useAlarm.setState({ alarms: [] })
  useRecordings.setState({ items: { r: { id: 'r', track: station, capture: 'done', text: 'on' } as never } })
  render(<AlarmWatch />)
  await act(async () => {})
  await wait(31)
  expect(night()).toBe(true)
  await plug(false)
  expect(night()).toBe(false)
})

it('shows the battery in the settings where the browser tells it', async () => {
  withBattery()
  battery.charging = false
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AlarmSection />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Battery: 80 %')).toBeInTheDocument()
  await plug(true)
  expect(screen.getByText('Battery: 80 %, charging')).toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: 'End night mode when the battery is low (20 % or less)' })).toBeChecked()
})
