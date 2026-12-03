import { render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

it.each([
  ['right', 'md:left-auto'],
  ['left', 'md:left-0'],
  ['top', 'md:order-first'],
  ['bottom', 'bottom-0'],
] as const)('places the player at the %s on wide screens', (playerPosition, expected) => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  usePrefs.setState({ lang: 'en', playerPosition })
  usePlayer.getState().play({ id: 'r', title: 'Radio', url: 'https://x.test/s', live: true })
  render(<PlayerBar />)
  expect(screen.getByRole('region', { name: 'Player' })).toHaveClass(expected, 'fixed', 'bottom-0')
})
