import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { useMusic } from '../music/store'
import { usePlayer } from '../player/store'
import { nextTime, useAlarm } from './store'

const station = { id: 'dlf', title: 'Deutschlandfunk', url: 'https://x.test/dlf.mp3', live: true }
const song = { id: 'one', name: 'Morning song', size: 3 }
const at = (h: number, m: number, day = 5) => new Date(2026, 0, day, h, m).getTime()
const alarms = () => useAlarm.getState().alarms
const ring = (time: string, change: object = {}) => {
  useAlarm.getState().add()
  const { id } = alarms().at(-1)!
  useAlarm.getState().change(id, { time, track: station, enabled: true, ...change })
  return id
}

beforeEach(() => {
  window.location.hash = 'settings'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  useAlarm.setState({ alarms: [], ringing: null, awake: false })
  useMusic.setState({ songs: [] })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json')
    ? [{ id: 'dlf', name: 'Deutschlandfunk', kind: 'radio', edition: 'de', category: 'news', url: station.url, homepage: 'https://x.test' }]
    : { items: [] })))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('finds the next time the clock shows the chosen hour', () => {
  expect(nextTime('07:30', at(6, 0))).toBe(at(7, 30))
  expect(nextTime('07:30', at(7, 30))).toBe(at(7, 30, 6))
})

it('programs several alarms in the settings, switches them off and deletes them', async () => {
  render(<App />)
  await userEvent.click(screen.getByRole('button', { name: 'Add alarm' }))
  await userEvent.click(screen.getByRole('button', { name: 'Add alarm' }))
  const first = within(screen.getByRole('group', { name: 'Alarm 1' }))
  const on = first.getByRole('checkbox', { name: 'Alarm on' })
  expect(on).toBeDisabled()
  await first.findByRole('option', { name: /Deutschlandfunk/ })
  await userEvent.selectOptions(first.getByLabelText('Alarm sound'), 'dlf')
  await userEvent.click(on)
  expect(alarms()[0]).toMatchObject({ enabled: true, repeat: true, track: { url: station.url, live: true } })
  expect(first.getByRole('status')).toHaveTextContent(/Next alarm.*\(in \d+ h \d+ min\)|Next alarm.*\(in \d+ min\)/)
  await userEvent.click(on)
  expect(alarms()[0]).toMatchObject({ enabled: false, next: null })
  await userEvent.click(within(screen.getByRole('group', { name: 'Alarm 2' })).getByRole('button', { name: 'Delete alarm' }))
  expect(alarms()).toHaveLength(1)
})

it('lets a song of the device sound as alarm', async () => {
  useMusic.setState({ songs: [song] })
  useAlarm.getState().add()
  render(<App />)
  await userEvent.selectOptions(screen.getByLabelText('Alarm sound'), 'local:one')
  expect(alarms()[0].track).toMatchObject({ title: 'Morning song', live: false, url: expect.stringContaining('one') })
})

it('shows the time left in the settings and a mark on the settings icon while an alarm is on', () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(at(4, 35))
  window.location.hash = 'radio'
  render(<App />)
  const settings = () => screen.getByRole('link', { name: 'Settings' })
  expect(settings().querySelector('.alarm-mark')).toBeNull()
  act(() => void ring('09:00'))
  act(() => void ring('07:00'))
  expect(settings().querySelector('sup.alarm-mark')).not.toBeNull()
  expect(settings()).toHaveAccessibleDescription('An alarm is on')
  act(() => {
    window.location.hash = 'settings'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
  expect(screen.getByRole('heading', { name: 'Alarm (in 2 h 25 min)' })).toBeInTheDocument()
})

it('keeps a repeating alarm for the next day and switches off one that rings once', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(at(6, 59) + 50_000)
  ring('07:00', { repeat: false })
  ring('07:00')
  render(<App />)
  expect(usePlayer.getState().track).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(20_000))
  expect(usePlayer.getState()).toMatchObject({ track: { url: station.url }, autoplay: true })
  expect(screen.getByRole('alert')).toHaveTextContent('Deutschlandfunk')
  expect(alarms()[0]).toMatchObject({ enabled: false, next: null })
  expect(alarms()[1]).toMatchObject({ enabled: true, next: at(7, 0, 6) })
  await userEvent.click(screen.getByRole('button', { name: 'Stop alarm' }))
  expect(usePlayer.getState().track).toBeNull()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('does not ring for a time that passed long ago while the app was closed', () => {
  useAlarm.setState({ alarms: [{ id: 'a', enabled: true, repeat: true, track: station, time: '07:00', next: at(7, 0) }] })
  useAlarm.getState().tick(at(12, 0))
  expect(usePlayer.getState().track).toBeNull()
  expect(alarms()[0].next).toBe(at(7, 0, 6))
})

it('keeps the single alarm of earlier versions', () => {
  const migrate = useAlarm.persist.getOptions().migrate!
  expect(migrate({ enabled: true, time: '06:30', station, next: 5, awake: false }, 0)).toMatchObject({ awake: false, alarms: [{ time: '06:30', track: station, enabled: true, repeat: true, next: 5 }] })
  expect(migrate({ enabled: false, time: '07:00', station: null, next: null, awake: true }, 0)).toMatchObject({ alarms: [] })
})
