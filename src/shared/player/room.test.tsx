import { act, render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { PAGE_CLASS, pageClass } from './layout'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

let height = 479
const room = () => document.documentElement.style.getPropertyValue('--player-room')

beforeEach(() => {
  height = 479
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => height)
  usePrefs.setState({ lang: 'en', playerPosition: 'bottom', playerPanel: 'normal', playerSizes: {}, ticker: false, playerInCard: false })
  document.documentElement.removeAttribute('style')
  usePlayer.getState().stop()
})

it('keeps under the page the room the player really takes, so the last cards can be reached', () => {
  usePlayer.getState().play({ id: 'tv', title: 'Channel', url: 'https://x.test/v.mp4', live: true, video: true })
  render(<PlayerBar />)
  expect(room()).toBe('479px')
  height = 90
  act(() => usePrefs.setState({ playerPanel: 'min' }))
  expect(room()).toBe('90px')
  act(() => usePlayer.getState().stop())
  expect(screen.queryByRole('region', { name: 'Player' })).not.toBeInTheDocument()
  expect(room()).toBe('')
})

it('never gives the room back while the player stays, which would jump the page up', () => {
  usePlayer.getState().play({ id: 'tv', title: 'Channel', url: 'https://x.test/v.mp4', live: true, video: true })
  render(<PlayerBar />)
  const removed = vi.spyOn(document.documentElement.style, 'removeProperty')
  act(() => usePlayer.getState().setTime(5))
  act(() => usePlayer.setState({ sounding: true }))
  act(() => usePrefs.setState({ playerSizes: { w: 400 } }))
  expect(removed).not.toHaveBeenCalledWith('--player-room')
})

it('asks the page for that room in every position of a phone, and when below on larger screens', () => {
  for (const position of ['right', 'left', 'top', 'bottom'] as const) expect(PAGE_CLASS[position]).toContain('pb-(--player-room,16rem)')
  expect(PAGE_CLASS.bottom).not.toContain('md:pb-')
  expect(pageClass('right', 'min')).toBe('pb-(--player-room,7rem)')
})

it('widens nothing for a video at a side', () => {
  usePrefs.setState({ playerPosition: 'right' })
  usePlayer.getState().play({ id: 'tv', title: 'Channel', url: 'https://x.test/v.mp4', live: true, video: true })
  render(<PlayerBar />)
  expect(document.documentElement.style.getPropertyValue('--player-w')).toBe('')
})
