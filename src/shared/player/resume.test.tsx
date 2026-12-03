import { render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

const episode = { id: 'ep', title: 'Episode', url: 'https://x.test/e.mp3', live: false }

beforeEach(() => usePrefs.setState({ lang: 'en' }))

it('stores the last track and position', () => {
  usePlayer.getState().play(episode)
  usePlayer.getState().savePosition(episode, 42)
  expect(JSON.parse(localStorage.getItem('rg-player')!).state).toMatchObject({ track: { id: 'ep' }, positions: { ep: 42 } })
})

it('restores it after reopening without starting playback by itself', async () => {
  localStorage.setItem('rg-player', JSON.stringify({ state: { track: episode, positions: { ep: 42 }, rate: 1 }, version: 0 }))
  usePlayer.setState({ track: null, autoplay: false })
  localStorage.setItem('rg-player', JSON.stringify({ state: { track: episode, positions: { ep: 42 }, rate: 1 }, version: 0 }))
  await usePlayer.persist.rehydrate()
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  render(<PlayerBar />)
  expect(screen.getByRole('region', { name: 'Player' })).toHaveTextContent('Episode')
  await new Promise((r) => setTimeout(r, 20))
  expect(play).not.toHaveBeenCalled()
})
