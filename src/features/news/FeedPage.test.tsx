import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { usePrefs } from '../../shared/i18n/prefs'
import { FeedPage } from './FeedPage'

const catalog = [
  { id: 'yt', name: 'tagesschau', kind: 'youtube', edition: 'de', category: 'news', url: 'u', homepage: 'h' },
]
const feed = { generatedAt: '', items: [{ id: 'yt:1', sourceId: 'yt', title: 'Heute', link: '', summary: '', videoId: 'x', views: 1063, date: '2025-12-01T00:00:00.000Z' }] }

it('shows items with source, date and view count', async () => {
  usePrefs.setState({ lang: 'en' })
  vi.stubGlobal('fetch', vi.fn(async (u: string) => new Response(JSON.stringify(u.endsWith('sources.json') ? catalog : feed))))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FeedPage kind="youtube" />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Heute')).toBeInTheDocument()
  expect(screen.getByText('tagesschau')).toBeInTheDocument()
  expect(screen.getByText(/Dec 1, 2025.*1,063 views/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Watch Heute' })).toBeInTheDocument()
})
