import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { nextTime, useAlarm } from './store'

const station = { id: 'dlf', title: 'Deutschlandfunk', url: 'https://x.test/dlf.mp3', live: true }

beforeEach(() => {
  window.location.hash = 'settings'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  useAlarm.setState({ enabled: false, time: '07:00', station: null, next: null, ringing: false, awake: false })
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
  const at = (h: number, m: number, day = 5) => new Date(2026, 0, day, h, m).getTime()
  expect(nextTime('07:30', at(6, 0))).toBe(at(7, 30))
  expect(nextTime('07:30', at(7, 30))).toBe(at(7, 30, 6))
})

it('is programmed in the settings with a radio station', async () => {
  render(<App />)
  const on = screen.getByRole('checkbox', { name: 'Alarm on' })
  expect(on).toBeDisabled()
  await screen.findByRole('option', { name: /Deutschlandfunk/ })
  await userEvent.selectOptions(screen.getByLabelText('Alarm station'), 'dlf')
  await userEvent.click(on)
  expect(useAlarm.getState()).toMatchObject({ enabled: true, station: { url: station.url, live: true } })
  expect(useAlarm.getState().next).toBeGreaterThan(Date.now())
  expect(screen.getByText(/Next alarm/)).toBeInTheDocument()
})

it('opens the station at the programmed time, again the next day, and can be stopped', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date(2026, 0, 5, 6, 59, 50))
  useAlarm.getState().program({ station, time: '07:00', enabled: true })
  render(<App />)
  expect(usePlayer.getState().track).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(20_000))
  expect(usePlayer.getState()).toMatchObject({ track: { url: station.url }, autoplay: true })
  expect(screen.getByRole('alert')).toHaveTextContent('Deutschlandfunk')
  expect(useAlarm.getState().next).toBe(new Date(2026, 0, 6, 7, 0).getTime())
  await userEvent.click(screen.getByRole('button', { name: 'Stop alarm' }))
  expect(usePlayer.getState().track).toBeNull()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('does not ring for a time that passed long ago while the app was closed', () => {
  useAlarm.setState({ enabled: true, station, time: '07:00', next: new Date(2026, 0, 5, 7, 0).getTime() })
  useAlarm.getState().tick(new Date(2026, 0, 5, 12, 0).getTime())
  expect(usePlayer.getState().track).toBeNull()
  expect(useAlarm.getState().next).toBe(new Date(2026, 0, 6, 7, 0).getTime())
})
