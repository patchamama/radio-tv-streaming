import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AlarmSection } from '../../features/settings/AlarmSection'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from '../player/PlayerBar'
import { usePlayer } from '../player/store'
import { AlarmWatch } from './AlarmWatch'
import { openFromNotice } from './notice-click'
import { useAlarm } from './store'

const station = { id: 'dlf', title: 'Deutschlandfunk', url: 'https://radio.test/live.mp3', live: true }
const play = vi.fn(async () => {})
const pause = vi.fn()
const close = vi.fn()
const showNotification = vi.fn(async () => {})
const requestPermission = vi.fn(async () => 'granted')
const handlers: Record<string, (() => void) | null> = {}

const permission = (value: string) => vi.stubGlobal('Notification', { permission: value, requestPermission })

beforeEach(() => {
  usePrefs.setState({ lang: 'en', ticker: false })
  usePlayer.getState().stop()
  useAlarm.setState({ alarms: [{ id: 'a', time: '07:00', track: station, enabled: true, repeat: true, next: Date.now() + 3_600_000 }], ringing: null, awake: true, starting: 0 })
  vi.stubGlobal('fetch', vi.fn(async () => Response.json([])))
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:night'), revokeObjectURL: vi.fn() }))
  const registration = { showNotification, getNotifications: vi.fn(async () => [{ close }]) }
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(registration) } })
  Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: { setActionHandler: (name: string, h: (() => void) | null) => (handlers[name] = h), setPositionState: vi.fn() } })
  permission('granted')
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause)
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
  for (const mock of [play, pause, close, showNotification, requestPermission]) mock.mockClear()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'serviceWorker')
  Reflect.deleteProperty(navigator, 'mediaSession')
})

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AlarmWatch />
      <AlarmSection />
      <PlayerBar />
    </QueryClientProvider>,
  )
const audio = () => document.querySelector('audio')!
async function begin() {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  show()
  await userEvent.click(screen.getByRole('button', { name: 'Start night mode' }))
}
const stopped = (is: boolean) => Object.defineProperty(audio(), 'paused', { value: is, configurable: true })
const sounds = () => act(() => (stopped(false), usePlayer.setState({ sounding: true })))
const cut = () => act(() => (stopped(true), usePlayer.setState({ sounding: false })))
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

it('asks to be allowed to warn when night mode starts', async () => {
  permission('default')
  await begin()
  expect(requestPermission).toHaveBeenCalled()
})

it('tries to go on the very moment the silence is cut', async () => {
  await begin()
  sounds()
  play.mockClear()
  cut()
  await wait(400)
  expect(play.mock.calls.length).toBeGreaterThanOrEqual(2)
})

it('warns with a notification while it stays cut, and takes it back when it goes on', async () => {
  await begin()
  sounds()
  cut()
  await wait(2000)
  expect(showNotification).toHaveBeenCalledWith('Night mode is interrupted', expect.objectContaining({ tag: 'rg-night' }))
  close.mockClear()
  sounds()
  await wait(10)
  expect(close).toHaveBeenCalled()
})

it('does not warn while starting, nor when the silence returns at once', async () => {
  await begin()
  cut()
  await wait(2000)
  sounds()
  cut()
  await wait(200)
  sounds()
  await wait(2000)
  expect(showNotification).not.toHaveBeenCalled()
})

it('ignores the pause and stop buttons of headsets and of the locked screen', async () => {
  await begin()
  pause.mockClear()
  act(() => (handlers.pause!(), handlers.stop!()))
  expect(pause).not.toHaveBeenCalled()
  expect(usePlayer.getState().track?.title).toMatch(/Night mode/)
  fireEvent.click(screen.getByRole('button', { name: 'End night mode' }))
  act(() => usePlayer.getState().play(station))
  act(() => handlers.pause!())
  expect(pause).toHaveBeenCalled()
})

it('opens the app again from the notification', async () => {
  const focus = vi.fn()
  const openWindow = vi.fn()
  const clients = (open: object[]) => ({ matchAll: async () => open, openWindow }) as unknown as Parameters<typeof openFromNotice>[0]
  await openFromNotice(clients([{ url: 'https://app.test/#settings', focus }]), 'https://app.test/')
  expect(focus).toHaveBeenCalled()
  await openFromNotice(clients([]), 'https://app.test/')
  expect(openWindow).toHaveBeenCalledWith('https://app.test/#settings')
})
