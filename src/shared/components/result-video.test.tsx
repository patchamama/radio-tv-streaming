import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from '../player/PlayerBar'
import { usePlayer } from '../player/store'
import { ResultCard } from './ResultCard'

beforeEach(() => {
  usePrefs.setState({ lang: 'en' })
  usePlayer.getState().stop()
})

it('plays a video found by the search in the player', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ul><ResultCard result={{ id: 'r', title: 'Found', videoId: 'abcdefghijk', link: 'https://www.youtube.com/watch?v=abcdefghijk' }} /></ul>
      <PlayerBar />
    </QueryClientProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Play Found' }))
  expect(document.querySelector('li iframe')).toBeNull()
  expect(screen.getByRole('region', { name: 'Player' }).querySelector('iframe')!.src).toContain('embed/abcdefghijk')
})
