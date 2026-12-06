import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  usePrefs.setState({ lang: 'en', playerPosition: 'bottom', playerPanel: 'normal', playerSizes: {}, ticker: false })
  document.documentElement.removeAttribute('style')
  usePlayer.getState().play({ id: 'tv', title: 'Channel', url: 'https://x.test/v.mp4', live: true, video: true })
})

const panel = () => screen.getByRole('region', { name: 'Player' })

it('maximizes, minimizes and restores the player without restarting it', async () => {
  render(<PlayerBar />)
  const video = document.querySelector('video')
  expect(screen.queryByRole('button', { name: 'Normal player' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Maximize player' }))
  expect(panel()).toHaveClass('panel-max')
  await userEvent.click(screen.getByRole('button', { name: 'Minimize player' }))
  expect(panel()).toHaveClass('panel-min')
  await userEvent.click(screen.getByRole('button', { name: 'Normal player' }))
  expect(panel()).toHaveClass('panel-normal')
  expect(document.querySelector('video')).toBe(video)
})

it('changes the height of a bottom player by moving the line, also with the keyboard', () => {
  window.innerHeight = 800
  render(<PlayerBar />)
  const line = screen.getByRole('separator', { name: 'Resize player' })
  expect(line).toHaveAttribute('aria-orientation', 'horizontal')
  fireEvent.pointerDown(line, { pointerId: 1, clientY: 600 })
  fireEvent.pointerMove(line, { pointerId: 1, clientY: 500 })
  fireEvent.pointerUp(line, { pointerId: 1 })
  expect(usePrefs.getState().playerSizes.h).toBe(300)
  expect(document.documentElement.style.getPropertyValue('--player-h')).toBe('300px')
  fireEvent.keyDown(line, { key: 'ArrowUp' })
  expect(usePrefs.getState().playerSizes.h).toBe(324)
  fireEvent.pointerMove(line, { pointerId: 1, clientY: 100 })
  expect(usePrefs.getState().playerSizes.h).toBe(324)
})

it('changes the width of a side player and keeps it within limits', () => {
  window.innerWidth = 1200
  usePrefs.setState({ playerPosition: 'right' })
  render(<PlayerBar />)
  const line = screen.getByRole('separator', { name: 'Resize player' })
  expect(line).toHaveAttribute('aria-orientation', 'vertical')
  fireEvent.pointerDown(line, { pointerId: 1, clientX: 800 })
  fireEvent.pointerMove(line, { pointerId: 1, clientX: 700 })
  expect(usePrefs.getState().playerSizes.w).toBe(500)
  fireEvent.pointerMove(line, { pointerId: 1, clientX: 10 })
  expect(usePrefs.getState().playerSizes.w).toBe(840)
  fireEvent.pointerMove(line, { pointerId: 1, clientX: 1190 })
  expect(usePrefs.getState().playerSizes.w).toBe(240)
})

it('gives the title the whole row on wide screens, so the sound controls go one level below and what is on air has room', async () => {
  render(<PlayerBar />)
  const title = screen.getByText('Channel').closest('.panel-keep')!
  expect(title).toHaveClass('md:basis-full')
  await userEvent.click(screen.getByRole('button', { name: 'Minimize player' }))
  expect(screen.getByText('Channel').closest('.panel-keep')).not.toHaveClass('md:basis-full')
})

it('writes the size actions out in words next to their icons, for wide screens', () => {
  render(<PlayerBar />)
  expect(screen.getByRole('button', { name: 'Minimize player' })).toHaveTextContent('Minimize')
})
