import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { usePrefs } from '../../shared/i18n/prefs'
import { usePlayer } from '../../shared/player/store'

const base = { edition: 'de', category: 'news', homepage: 'https://x.test/' }
const catalog = [
  { ...base, id: 'phoenix-tv', name: 'phoenix', kind: 'tv', url: 'https://x.test/live.m3u8', library: { type: 'ard', key: 'phoenix' } },
  { ...base, id: 'other', name: 'Other TV', kind: 'tv', url: 'https://x.test/other.m3u8' },
]
const item = 'https://api.ardmediathek.de/page-gateway/pages/phoenix/item/abc'
const teaser = { id: 'abc', mediumTitle: 'Great documentary', images: { aspect16x9: { src: 'https://img.test/a?w={width}' } }, links: { target: { href: item } } }

beforeEach(() => {
  window.location.hash = 'tv'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async (input: string) => {
    const url = String(input)
    const body = url.includes('sources.json') ? catalog
      : url.includes('/home') ? { widgets: [{ title: 'New videos', teasers: [teaser] }, { title: 'Nature', teasers: [{ ...teaser, id: 'zzz', mediumTitle: 'Wild' }] }] }
      : url.startsWith(item) ? { widgets: [{ synopsis: 'What it is about', mediaCollection: { embedded: { streams: [{ media: [{ url: 'https://v.test/v.mp4', mimeType: 'video/mp4' }] }] } } }] }
      : {}
    return new Response(JSON.stringify(body))
  }))
})
afterEach(() => vi.unstubAllGlobals())

it('opens the library of a channel from its card and shows covers, titles and descriptions', async () => {
  render(<App />)
  const link = await screen.findByRole('link', { name: 'Media library: phoenix' })
  expect(screen.queryByRole('link', { name: 'Media library: Other TV' })).not.toBeInTheDocument()
  await userEvent.click(link)
  expect(await screen.findByRole('heading', { name: 'Great documentary' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Media library: phoenix (1)' })).toBeInTheDocument()
  expect(await screen.findByText('What it is about')).toBeInTheDocument()
  expect(document.querySelector('img[src="https://img.test/a?w=480"]')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Watch Great documentary' }))
  expect(usePlayer.getState().track).toMatchObject({ url: 'https://v.test/v.mp4', video: true })
  await userEvent.click(screen.getByRole('radio', { name: 'Nature (1)' }))
  expect(await screen.findByRole('heading', { name: 'Wild' })).toBeInTheDocument()
})
