import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PlayButton } from '../components/PlayButton'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

const track = { id: 'one', title: 'One', url: 'https://x.test/one.mp3', live: true }
let paused = true

beforeEach(() => {
  paused = true
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(() => paused)
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  usePrefs.setState({ lang: 'en', playerPosition: 'bottom', playerPanel: 'normal', playerSizes: {}, ticker: false })
  usePlayer.getState().stop()
})

it('moves the player from the player itself, on tablets and desktops', async () => {
  usePlayer.getState().play(track)
  render(<PlayerBar />)
  const places = screen.getByRole('group', { name: 'Player position' })
  expect(places).toHaveClass('hidden', 'md:flex')
  expect(within(places).getByRole('button', { name: 'Bottom' })).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(within(places).getByRole('button', { name: 'Left' }))
  expect(usePrefs.getState().playerPosition).toBe('left')
  expect(within(places).getByRole('button', { name: 'Left' })).toHaveAttribute('aria-pressed', 'true')
})

it('turns the button of the playing card into a spinning pause and back', async () => {
  const choose = vi.fn(() => usePlayer.getState().play(track))
  const other = vi.fn()
  render(
    <>
      <PlayButton label="Listen One" name="One" url={track.url} onClick={choose} />
      <PlayButton label="Listen Two" name="Two" url="https://x.test/two.mp3" onClick={other} />
      <PlayerBar />
    </>,
  )
  const button = screen.getByRole('button', { name: 'Listen One' })
  expect(button).not.toHaveClass('is-sounding')
  await userEvent.click(button)
  const audio = document.querySelector('audio')!
  paused = false
  act(() => void fireEvent.play(audio))
  expect(button).toHaveClass('is-sounding')
  expect(button).toHaveAccessibleName('Pause: One')
  expect(screen.getByRole('button', { name: 'Listen Two' })).not.toHaveClass('is-sounding')
  vi.mocked(HTMLMediaElement.prototype.pause).mockClear()
  await userEvent.click(button)
  expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled()
  paused = true
  act(() => void fireEvent.pause(audio))
  expect(button).not.toHaveClass('is-sounding')
  expect(button).toHaveAccessibleName('Listen One')
  vi.mocked(HTMLMediaElement.prototype.play).mockClear()
  await userEvent.click(button)
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()
  expect(choose).toHaveBeenCalledTimes(1)
})
