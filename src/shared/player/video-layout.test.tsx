import { act, render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

const video = { id: 'tv', title: 'Channel', url: 'https://x.test/v.mp4', live: true, video: true }
const audio = { id: 'radio', title: 'Station', url: 'https://x.test/a.mp3', live: true }
const room = (name: string) => document.documentElement.style.getPropertyValue(name)

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  usePrefs.setState({ lang: 'en', playerPosition: 'top', playerPanel: 'normal', playerSizes: {}, ticker: false, playerInCard: false })
  document.documentElement.removeAttribute('style')
  usePlayer.getState().stop()
})

const panel = () => screen.getByRole('region', { name: 'Player' })

it('gives a video a roomy panel, and leaves audio as it was', () => {
  usePlayer.getState().play(video)
  render(<PlayerBar />)
  expect(panel()).toHaveClass('panel-video', 'panel-flat')
  expect(room('--player-h')).toBe('min(45vh, calc(35vw + 1rem))')
  expect(room('--player-w')).toBe('min(44vw, 48rem)')
  act(() => usePlayer.getState().play(audio))
  expect(panel()).not.toHaveClass('panel-video')
  expect(room('--player-h')).toBe('')
  expect(room('--player-w')).toBe('')
})

it('keeps the size the person gave the panel', () => {
  usePrefs.setState({ playerSizes: { w: 500, h: 600 } })
  usePlayer.getState().play(video)
  render(<PlayerBar />)
  expect(room('--player-h')).toBe('600px')
  expect(room('--player-w')).toBe('500px')
})
