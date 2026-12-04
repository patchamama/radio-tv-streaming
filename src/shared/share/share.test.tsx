import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { ItemCard } from '../components/ItemCard'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { parseShared, shareUrl } from './link'

const episode = { id: 'show:1', sourceId: 'show', title: 'Episode & more', link: 'https://x.test/1', summary: '', audioUrl: 'https://x.test/1.mp3?a=1&b=2' }

beforeEach(() => {
  window.history.replaceState(null, '', '/')
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json') ? [] : { items: [] })))
})
afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
  Reflect.deleteProperty(navigator, 'share')
})

it('writes what is shared into the address of the published app and reads it back', () => {
  const item = { title: 'A & B', from: 'Show', url: 'https://x.test/a.mp3?t=1&u=2', channel: 'show', page: 'https://x.test/a' }
  const address = new URL(shareUrl(item))
  expect(address.origin + address.pathname).toBe('https://patchamama.github.io/radio-tv-streaming/')
  expect(parseShared(address.search)).toEqual(item)
})

it('refuses addresses that are not what they claim', () => {
  expect(parseShared('?title=x')).toBeNull()
  expect(parseShared('?share=1&title=x&url=javascript:alert(1)')).toBeNull()
  expect(parseShared('?share=1&title=x&page=data:text/html,hi')).toBeNull()
  expect(parseShared('?share=1&title=x&embed=https://evil.test/embeds/1')).toBeNull()
  expect(parseShared('?share=1&title=x&yt=<script>')).toBeNull()
  expect(parseShared('?share=1&url=https://x.test/a.mp3')).toBeNull()
})

it('hands the link of a card to the share sheet of the phone', async () => {
  const share = vi.fn(async () => {})
  Object.defineProperty(navigator, 'share', { configurable: true, value: share })
  render(<ul><ItemCard item={episode} sourceName="Show" /></ul>)
  await userEvent.click(screen.getByRole('button', { name: 'Share: Episode & more' }))
  const sent = (share.mock.calls[0] as unknown as [{ title: string; url: string }])[0]
  expect(sent.title).toBe('Episode & more')
  expect(parseShared(new URL(sent.url).search)).toMatchObject({ url: episode.audioUrl, from: 'Show', page: episode.link })
})

it('copies the link where there is no share sheet', async () => {
  const user = userEvent.setup()
  render(<ul><ItemCard item={episode} sourceName="Show" /></ul>)
  await user.click(screen.getByRole('button', { name: 'Share: Episode & more' }))
  expect(await screen.findByRole('button', { name: 'Link copied: Episode & more' })).toBeInTheDocument()
  expect(await navigator.clipboard.readText()).toContain('?share=1')
})

it('opens a shared address on a card that plays it, and only when asked', async () => {
  window.history.replaceState(null, '', new URL(shareUrl({ title: 'Shared one', from: 'Show', url: 'https://x.test/s.mp3' })).search)
  render(<App />)
  const main = within(screen.getByRole('main'))
  expect(main.getByRole('heading', { name: 'Shared one' })).toBeInTheDocument()
  expect(usePlayer.getState().track).toBeNull()
  await act(() => userEvent.click(main.getByRole('button', { name: 'Play Shared one' })))
  expect(usePlayer.getState().track).toMatchObject({ url: 'https://x.test/s.mp3', title: 'Shared one', subtitle: 'Show', live: false })
})

it('opens a shared video on its card', () => {
  window.history.replaceState(null, '', new URL(shareUrl({ title: 'Clip', from: 'Channel', yt: 'abcdefghijk' })).search)
  render(<App />)
  expect(within(screen.getByRole('main')).getByRole('button', { name: 'Watch Clip' })).toBeInTheDocument()
})
