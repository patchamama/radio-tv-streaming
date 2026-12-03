import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { SearchPage } from './SearchPage'

it('searches the selected providers and shows plays', async () => {
  usePrefs.setState({ lang: 'en' })
  vi.stubGlobal('fetch', vi.fn(async (u: string) => {
    if (u.includes('radio-browser')) return new Response(JSON.stringify([{ stationuuid: '1', name: 'Klima FM', url_resolved: 'https://x.test', country: 'Germany', clickcount: 7, homepage: '' }]))
    if (u.endsWith('sources.json')) return new Response('[]')
    return new Response('{}', { status: 500 })
  }))
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SearchPage />
    </QueryClientProvider>,
  )
  await userEvent.type(screen.getByRole('searchbox'), 'klima')
  await userEvent.click(screen.getByRole('button', { name: 'Search' }))
  expect(await screen.findByText('Klima FM')).toBeInTheDocument()
  expect(screen.getByText(/7 plays/)).toBeInTheDocument()
  expect((await screen.findAllByText('Could not load.')).length).toBeGreaterThan(0)
})
