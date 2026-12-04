import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { recordPlayback, useHistory } from '../../shared/history/store'
import { usePrefs } from '../../shared/i18n/prefs'
import { PlayerBar } from '../../shared/player/PlayerBar'
import { usePlayer } from '../../shared/player/store'
import { ProgramCard } from './ProgramCard'

const source = { id: 'arte-de', name: 'ARTE', kind: 'tv' as const, edition: 'de' as const, category: 'culture' as const, url: 'https://x.test/a', homepage: 'https://x.test/' }
const program = { id: 'arte:1', title: 'Film', link: 'https://www.arte.tv/de/videos/1/', embed: 'https://www.arte.tv/embeds/de/120441-000-A?autoplay=true' }

it('plays an embeddable programme in the player and still offers its page', async () => {
  usePrefs.setState({ lang: 'en' })
  usePlayer.getState().stop()
  useHistory.setState({ entries: [] })
  const forget = recordPlayback()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ul><ProgramCard program={program} source={source} /></ul>
      <PlayerBar />
    </QueryClientProvider>,
  )
  expect(screen.getByRole('link', { name: 'Read: Film' })).toHaveAttribute('target', '_blank')
  await userEvent.click(screen.getByRole('button', { name: 'Watch Film' }))
  expect(document.querySelector('li iframe')).toBeNull()
  expect(screen.getByRole('region', { name: 'Player' }).querySelector('iframe')).toHaveAttribute('src', program.embed)
  expect(screen.getByRole('listitem')).toHaveAttribute('aria-current', 'true')
  expect(useHistory.getState().entries[0]).toMatchObject({ embed: program.embed, track: { title: 'Film', page: true } })
  await userEvent.click(screen.getByRole('button', { name: 'Close: Film' }))
  expect(document.querySelector('iframe')).not.toBeInTheDocument()
  forget()
})
