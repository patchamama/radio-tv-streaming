import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { LiveNow } from './LiveNow'

it('shows what is on air, without date or time', async () => {
  usePrefs.setState({ lang: 'en' })
  vi.stubGlobal('fetch', vi.fn(async () => Response.json([{ broadcasts: [{ title: 'Journal', start: Date.now() - 1000, end: Date.now() + 60_000 }] }])))
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <LiveNow guide={{ type: 'orf', key: 'oe1' }} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Journal')).toBeInTheDocument()
  expect(container.textContent).not.toMatch(/\d{1,2}:\d{2}/)
})
