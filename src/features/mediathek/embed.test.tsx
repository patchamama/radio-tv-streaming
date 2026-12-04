import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useHistory } from '../../shared/history/store'
import { usePrefs } from '../../shared/i18n/prefs'
import { ProgramCard } from './ProgramCard'

const source = { id: 'arte-de', name: 'ARTE', kind: 'tv' as const, edition: 'de' as const, category: 'culture' as const, url: 'https://x.test/a', homepage: 'https://x.test/' }
const program = { id: 'arte:1', title: 'Film', link: 'https://www.arte.tv/de/videos/1/', embed: 'https://www.arte.tv/embeds/de/120441-000-A?autoplay=true' }

it('plays an embeddable programme inside the app and still offers its page', async () => {
  usePrefs.setState({ lang: 'en' })
  useHistory.setState({ entries: [] })
  render(<QueryClientProvider client={new QueryClient()}><ul><ProgramCard program={program} source={source} /></ul></QueryClientProvider>)
  expect(screen.getByRole('link', { name: 'Read: Film' })).toHaveAttribute('target', '_blank')
  await userEvent.click(screen.getByRole('button', { name: 'Watch Film' }))
  expect(document.querySelector('iframe')).toHaveAttribute('src', program.embed)
  expect(useHistory.getState().entries[0]).toMatchObject({ embed: program.embed, track: { title: 'Film', page: true } })
  await userEvent.click(screen.getByRole('button', { name: 'Close: Film' }))
  expect(document.querySelector('iframe')).not.toBeInTheDocument()
})
