import { act, fireEvent, render } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { useRecordings, type Recording } from '../recording/store'
import { AlarmWatch } from './AlarmWatch'
import { isNight } from './night'
import { useAlarm } from './store'

const track = { id: 'dlf', title: 'Deutschlandfunk', url: 'https://radio.test/live.mp3', live: true }
const recording = (patch: Partial<Recording> = {}): Recording => ({ id: 'r', track, at: Date.now(), language: 'de', seconds: 0, starts: [], type: 'audio/mpeg', capture: 'on', text: 'on', written: 0, ...patch })
const record = (...list: Recording[]) => act(() => useRecordings.setState({ items: Object.fromEntries(list.map((r) => [r.id, r])) }))
const night = () => isNight(usePlayer.getState().track?.url)
const wait = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000))
const hide = (state: string) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state })
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
}

beforeEach(() => {
  vi.useFakeTimers()
  usePrefs.setState({ lang: 'en' })
  usePlayer.getState().stop()
  useAlarm.setState({ alarms: [], ringing: null, awake: true, starting: 0 })
  useRecordings.setState({ items: {} })
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:night'), revokeObjectURL: vi.fn() }))
})
afterEach(() => {
  Reflect.deleteProperty(document, 'visibilityState')
  useRecordings.setState({ items: {} })
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('goes into night mode while recording once the app is left alone and silent', () => {
  render(<AlarmWatch />)
  record(recording())
  wait(25)
  expect(night()).toBe(false)
  wait(6)
  expect(night()).toBe(true)
})

it('waits again after every touch', () => {
  render(<AlarmWatch />)
  record(recording())
  wait(20)
  fireEvent.pointerDown(document.body)
  wait(20)
  expect(night()).toBe(false)
  wait(11)
  expect(night()).toBe(true)
})

it('goes at once when the screen is locked or the app put away', () => {
  render(<AlarmWatch />)
  record(recording())
  hide('hidden')
  expect(night()).toBe(true)
})

it('leaves alone what sounds, an alarm ringing, and players of other pages', () => {
  render(<AlarmWatch />)
  record(recording())
  act(() => (usePlayer.getState().play(track), usePlayer.setState({ sounding: true })))
  wait(60)
  expect(night()).toBe(false)
  act(() => (usePlayer.getState().play({ ...track, url: 'spotify:episode:1' }), usePlayer.setState({ sounding: false })))
  wait(60)
  expect(night()).toBe(false)
  act(() => usePlayer.getState().stop())
  const video = document.body.appendChild(document.createElement('iframe'))
  wait(60)
  expect(night()).toBe(false)
  video.remove()
  act(() => useAlarm.setState({ ringing: track }))
  wait(60)
  expect(night()).toBe(false)
})

it('does nothing when nothing is being recorded', () => {
  render(<AlarmWatch />)
  record(recording({ capture: 'done' }))
  wait(60)
  hide('hidden')
  expect(night()).toBe(false)
})

it('does not come back for the same recording once ended by hand', () => {
  render(<AlarmWatch />)
  record(recording())
  wait(31)
  act(() => usePlayer.getState().stop())
  wait(120)
  expect(night()).toBe(false)
  record(recording(), recording({ id: 's', track: { ...track, url: 'https://other.test/a.mp3' } }))
  wait(31)
  expect(night()).toBe(true)
})
