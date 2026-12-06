import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { act } from 'react'
import { usePrefs } from '../i18n/prefs'
import type { Track } from '../types'
import { applyUpdate, useInstalled } from '../update'
import { carryOn, rememberPlaying, useCarry } from './carry-on'
import { CarryOnNotice } from './CarryOnNotice'
import { playerElement } from './element'
import { usePlayer } from './store'

const radio: Track = { id: 'dlf', title: 'Deutschlandfunk', url: 'https://x.test/live.mp3', live: true }
const episode: Track = { id: 'ep', title: 'Folge', url: 'https://x.test/ep.mp3', live: false }
const reload = vi.fn()
const real = window.location

beforeEach(() => {
  vi.useRealTimers()
  sessionStorage.clear()
  reload.mockClear()
  usePrefs.setState({ lang: 'en' })
  useCarry.setState({ waiting: null })
  useInstalled.setState({ ready: false })
  usePlayer.setState({ track: null, autoplay: false, sounding: false, time: 0, seekTo: null })
  playerElement.current = null
  Object.defineProperty(window, 'location', { configurable: true, value: { hash: '', search: '', reload } })
})
afterEach(() => Object.defineProperty(window, 'location', { configurable: true, value: real }))

/** What a new page finds: the track kept, waiting for the listener. */
const reopen = (track: Track | null) => {
  usePlayer.setState({ track, autoplay: false, sounding: false, time: 0, seekTo: null })
  carryOn()
}

it('goes on with the station that was sounding when the app updates itself', async () => {
  usePlayer.setState({ track: radio, autoplay: true, sounding: true })
  rememberPlaying()
  reopen(radio)
  expect(usePlayer.getState()).toMatchObject({ track: radio, autoplay: true })
})

it('goes on with an episode where it was, and with a channel the page does not keep', async () => {
  usePlayer.setState({ track: episode, autoplay: true, sounding: true, time: 95 })
  rememberPlaying()
  reopen(episode)
  expect(usePlayer.getState().seekTo).toBe(95)
  const framed: Track = { id: 'yt', title: 'TV', url: 'https://youtube.com/watch?v=abc', embed: 'https://www.youtube.com/embed/abc', live: true, video: true }
  usePlayer.setState({ track: framed, autoplay: true, sounding: false })
  await applyUpdate()
  reopen(null)
  expect(usePlayer.getState()).toMatchObject({ track: framed, autoplay: true })
})

it('stays quiet after updating when nothing was sounding, and only goes on once', async () => {
  usePlayer.setState({ track: radio, autoplay: true, sounding: false })
  await applyUpdate()
  reopen(radio)
  expect(usePlayer.getState().autoplay).toBe(false)
  usePlayer.setState({ track: radio, autoplay: true, sounding: true })
  rememberPlaying()
  reopen(radio)
  reopen(radio)
  expect(usePlayer.getState().autoplay).toBe(false)
})

it('forgets what was sounding long ago', async () => {
  usePlayer.setState({ track: radio, autoplay: true, sounding: true })
  rememberPlaying()
  vi.useFakeTimers({ now: Date.now() + 5 * 60_000 })
  reopen(radio)
  expect(usePlayer.getState().autoplay).toBe(false)
})

it('offers one touch to go on when the browser lets no sound start by itself', async () => {
  usePlayer.setState({ track: radio, autoplay: true, sounding: true })
  rememberPlaying()
  vi.useFakeTimers({ shouldAdvanceTime: true })
  reopen(radio)
  const play = vi.fn(async () => {})
  playerElement.current = { play, paused: true } as unknown as HTMLVideoElement
  render(<CarryOnNotice />)
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
  await act(() => vi.advanceTimersByTimeAsync(4000))
  await userEvent.click(screen.getByRole('button', { name: 'Continue listening to Deutschlandfunk' }))
  expect(play).toHaveBeenCalled()
  act(() => usePlayer.setState({ sounding: true }))
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

it('does not reload while something sounds: it waits until the sound has stopped for a while', async () => {
  vi.useFakeTimers()
  usePlayer.setState({ track: radio, autoplay: true, sounding: true })
  await applyUpdate()
  expect(reload).not.toHaveBeenCalled()
  expect(useInstalled.getState().ready).toBe(true)
  // A stall that ends soon does not count as a stop.
  act(() => usePlayer.setState({ sounding: false }))
  await vi.advanceTimersByTimeAsync(1000)
  act(() => usePlayer.setState({ sounding: true }))
  await vi.advanceTimersByTimeAsync(10_000)
  expect(reload).not.toHaveBeenCalled()
  act(() => usePlayer.setState({ sounding: false }))
  await vi.advanceTimersByTimeAsync(4000)
  expect(reload).toHaveBeenCalledTimes(1)
  expect(useInstalled.getState().ready).toBe(false)
})

it('reloads at once when nothing sounds', async () => {
  usePlayer.setState({ track: radio, autoplay: true, sounding: false })
  await applyUpdate()
  expect(reload).toHaveBeenCalledTimes(1)
})
