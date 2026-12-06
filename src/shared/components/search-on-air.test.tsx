import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { usePrefs } from '../i18n/prefs'
import { SearchOnAir } from './SearchOnAir'

beforeEach(() => usePrefs.setState({ lang: 'en' }))
afterEach(() => vi.unstubAllGlobals())

const stream = (title: string) => {
  const body = new TextEncoder().encode(`StreamTitle='${title}';`)
  const pad = new Uint8Array(Math.ceil(body.length / 16) * 16)
  pad.set(body)
  const audio = new Uint8Array(100)
  const out = new Uint8Array(100 + 1 + pad.length)
  out.set(audio)
  out[100] = pad.length / 16
  out.set(pad, 101)
  return out
}

it('offers a search on Spotify and one on YouTube for the title on air, and nothing while there is none', async () => {
  vi.stubGlobal('fetch', async () => new Response(new Uint8Array(stream('Miles Davis - So What')), { headers: { 'icy-metaint': '100' } }))
  render(<SearchOnAir stream="https://radio.test/jazz" />)
  const spotify = await screen.findByRole('link', { name: 'Search on Spotify: Miles Davis - So What' })
  expect(spotify).toHaveAttribute('href', 'https://open.spotify.com/search/Miles%20Davis%20-%20So%20What')
  expect(spotify).toHaveAttribute('target', '_blank')
  expect(screen.getByRole('link', { name: 'Search on YouTube: Miles Davis - So What' })).toHaveAttribute('href', 'https://www.youtube.com/results?search_query=Miles%20Davis%20-%20So%20What')
})

it('shows nothing when no title is known', () => {
  vi.stubGlobal('fetch', async () => new Response(new Uint8Array(10)))
  const { container } = render(<QueryClientProvider client={new QueryClient()}><SearchOnAir /></QueryClientProvider>)
  expect(container).toBeEmptyDOMElement()
})
