import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { usePrefs } from '../../shared/i18n/prefs'

const source = { id: 'show', name: 'The Show', kind: 'podcast', edition: 'de', category: 'news', url: 'https://x.test/feed.xml', homepage: 'https://x.test', cors: true }
const episode = (n: number) => ({ id: `show:${n}`, sourceId: 'show', title: `Episode ${n}`, link: `https://x.test/${n}`, summary: '', audioUrl: `https://x.test/${n}.mp3`, date: `2026-01-0${n}T10:00:00Z` })
let full = true

beforeEach(() => {
  full = true
  window.location.hash = 'podcast'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  vi.stubGlobal('fetch', vi.fn(async (input: string) => {
    const url = String(input)
    if (url.endsWith('sources.json')) return Response.json([source])
    if (url.endsWith('feeds/de.json')) return Response.json({ items: [episode(3)] })
    if (url.endsWith('channels/show.json') && full) return Response.json({ items: [episode(3), episode(2), episode(1)] })
    if (url === source.url) return new Response('<rss><channel><item><title>Direct one</title><enclosure url="https://x.test/d.mp3" type="audio/mpeg"/></item></channel></rss>')
    return new Response('', { status: 404 })
  }))
})
afterEach(() => vi.unstubAllGlobals())

it('opens the channel of an episode with everything it published', async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('link', { name: 'All episodes: The Show' }))
  expect(await screen.findByRole('heading', { name: 'The Show (3)' })).toBeInTheDocument()
  const main = within(screen.getByRole('main'))
  expect(main.getByRole('heading', { name: 'Episode 1' })).toBeInTheDocument()
  expect(main.queryByRole('link', { name: 'All episodes: The Show' })).not.toBeInTheDocument()
})

it('reads the feed itself when the full list was not published', async () => {
  full = false
  window.location.hash = 'channel/show'
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'Direct one' })).toBeInTheDocument()
})
