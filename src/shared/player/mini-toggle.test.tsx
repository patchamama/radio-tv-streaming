import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

let paused = true
let play: ReturnType<typeof vi.spyOn>
let pause: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  paused = true
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(() => paused)
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  usePrefs.setState({ lang: 'en', playerPosition: 'bottom', playerPanel: 'min', playerSizes: {}, ticker: false })
  usePlayer.getState().stop()
  usePlayer.getState().play({ id: 'one', title: 'One', url: 'https://x.test/one.mp3', live: true })
})

it('always offers play or pause on the minimized player', async () => {
  render(<PlayerBar />)
  const audio = document.querySelector('audio')!
  play.mockClear()
  await userEvent.click(screen.getByRole('button', { name: 'Play' }))
  expect(play).toHaveBeenCalled()
  paused = false
  act(() => void fireEvent.play(audio))
  await userEvent.click(screen.getByRole('button', { name: 'Pause' }))
  expect(pause).toHaveBeenCalled()
  paused = true
  act(() => void fireEvent.pause(audio))
  expect(screen.getByRole('button', { name: 'Play' })).toHaveClass('panel-keep')
})

it('has it among the tools of the player when it is not minimized', () => {
  usePrefs.setState({ playerPanel: 'normal' })
  render(<PlayerBar />)
  expect(document.querySelectorAll('.panel-keep.icon-action')).toHaveLength(0)
  expect(document.querySelector('.player-play')!.closest('#player-options')).not.toBeNull()
})
