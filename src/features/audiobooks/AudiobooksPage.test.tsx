import { useFilterPanel } from '../../shared/components/filter-panel'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { AudiobooksPage } from './AudiobooksPage'

beforeEach(() => useFilterPanel.setState({ open: true }))

it('lists audiobooks by language and genre, then their chapters', async () => {
  usePrefs.setState({ lang: 'en' })
  const fetch = vi.fn(async (u: string) => {
    if (u.includes('advancedsearch')) return Response.json({ response: { docs: [{ identifier: 'faust', title: 'Faust', creator: 'Goethe', downloads: 1500 }] } })
    if (u.includes('metadata')) return Response.json({ files: [{ name: 'ch 1.mp3', title: 'Chapter 1', format: '128Kbps MP3' }] })
    return Response.json([])
  })
  vi.stubGlobal('fetch', fetch)
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AudiobooksPage />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Faust')).toBeInTheDocument()
  expect(screen.getByText(/Goethe.*1,500 plays/)).toBeInTheDocument()
  await userEvent.selectOptions(screen.getByLabelText('Genre'), 'poetry')
  const url = decodeURIComponent(String(fetch.mock.calls.filter(([u]) => u.includes('advancedsearch')).at(-1)![0]))
  expect(url).toContain('subject:(poetry)')
  await userEvent.click(await screen.findByRole('button', { name: 'episodes' }))
  expect(await screen.findByRole('button', { name: /▶ Chapter 1/ })).toBeInTheDocument()
})
