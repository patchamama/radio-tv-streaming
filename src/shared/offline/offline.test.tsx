import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { ItemCard } from '../components/ItemCard'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { watchConnection, useOnline } from './online'
import { canDownload, useSaved } from './saved'

const files = new Map<string, Response>()
const item = { id: 'e', sourceId: 's', title: 'Episode', link: 'https://x.test/e', summary: '', audioUrl: 'https://x.test/e.mp3' }
let line = true
const connection = (online: boolean) => {
  line = online
  act(() => void window.dispatchEvent(new Event(online ? 'online' : 'offline')))
}

beforeEach(() => {
  files.clear()
  line = true
  window.location.hash = 'radio'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  useSaved.setState({ items: {}, saving: {}, auto: true })
  useOnline.setState({ online: true })
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => line)
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(String(url).endsWith('.mp3') ? 'sound' : '[]')))
  vi.stubGlobal('caches', {
    open: async () => ({
      put: async (url: string, res: Response) => void files.set(url, res),
      match: async (url: string) => files.get(url),
      delete: async (url: string) => files.delete(url),
      keys: async () => [...files.keys()].map((url) => ({ url })),
    }),
  })
})
afterEach(() => vi.unstubAllGlobals())

it('warns while there is no internet and highlights the offline icon', async () => {
  render(<App />)
  const icon = screen.getByRole('link', { name: 'Offline listening' })
  expect(screen.queryByText(/No internet connection/)).not.toBeInTheDocument()
  expect(icon).not.toHaveClass('is-offline')
  connection(false)
  expect(screen.getByRole('status', { name: 'Connection' })).toHaveTextContent('No internet connection')
  expect(icon).toHaveClass('is-offline')
  connection(true)
  expect(screen.queryByText(/No internet connection/)).not.toBeInTheDocument()
})

it('notices a connection that is up but leads nowhere', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('network'))))
  const stop = watchConnection()
  expect(useOnline.getState().online).toBe(true)
  await vi.advanceTimersByTimeAsync(21_000)
  expect(useOnline.getState().online).toBe(false)
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}')))
  await vi.advanceTimersByTimeAsync(21_000)
  expect(useOnline.getState().online).toBe(true)
  stop()
  vi.useRealTimers()
})

it('offers saving only what can be kept', () => {
  const track = { id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: false }
  expect(canDownload(track)).toBe(true)
  for (const other of [{ ...track, live: true }, { ...track, page: true }, { ...track, url: 'https://x.test/a.m3u8?x=1' }, { ...track, url: 'spotify:episode:1' }])
    expect(canDownload(other)).toBe(false)
})

it('saves an episode from its card, then lists, plays and removes it from the offline page', async () => {
  const card = render(<ul><ItemCard item={item} sourceName="Show" /></ul>)
  await userEvent.click(screen.getByRole('button', { name: 'Download: Episode' }))
  expect(await screen.findByRole('button', { name: 'Remove download: Episode' })).toBeInTheDocument()
  expect(files.has(item.audioUrl)).toBe(true)
  card.unmount()
  window.location.hash = 'offline'
  connection(false)
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Play Episode' }))
  expect(usePlayer.getState().track?.url).toBe(item.audioUrl)
  await userEvent.click(within(screen.getByRole('main')).getByRole('button', { name: 'Remove download: Episode' }))
  expect(await screen.findByText(/Nothing saved yet/)).toBeInTheDocument()
  expect(files.size).toBe(0)
})

it('also lists what earlier versions saved without a title', async () => {
  files.set('https://x.test/old%20show.mp3', new Response('x'))
  window.location.hash = 'offline'
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'old show.mp3' })).toBeInTheDocument()
})

it('spins until the file is kept, also on the card opened again meanwhile', async () => {
  let arrive: (res: Response) => void = () => {}
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (arrive = resolve))))
  const first = render(<ul><ItemCard item={item} sourceName="Show" /></ul>)
  await userEvent.click(screen.getByRole('button', { name: 'Download: Episode' }))
  const busy = () => screen.getByRole('button', { name: 'Downloading…: Episode' })
  expect(busy().querySelector('.spinner')).toBeInTheDocument()
  expect(busy()).toBeDisabled()
  first.unmount()
  render(<ul><ItemCard item={item} sourceName="Show" /></ul>)
  expect(busy().querySelector('.spinner')).toBeInTheDocument()
  await act(async () => arrive(new Response('sound')))
  const done = await screen.findByRole('button', { name: 'Remove download: Episode' })
  expect(done.querySelector('.spinner')).not.toBeInTheDocument()
})

it('pins an automatic copy, which until then can also be removed from the offline page', async () => {
  files.set(item.audioUrl, new Response('x'))
  useSaved.setState({ items: { [item.audioUrl]: { track: { id: 'e', title: 'Episode', url: item.audioUrl, live: false }, at: 1, pinned: false } } })
  window.location.hash = 'offline'
  render(<App />)
  const main = within(screen.getByRole('main'))
  expect(await main.findByRole('heading', { name: /Played recently/ })).toBeInTheDocument()
  expect(main.getByRole('button', { name: 'Delete copy: Episode' })).toBeInTheDocument()
  await userEvent.click(main.getByRole('button', { name: 'Keep offline: Episode' }))
  expect(useSaved.getState().items[item.audioUrl].pinned).toBe(true)
  expect(main.getByRole('heading', { name: /Pinned/ })).toBeInTheDocument()
  expect(main.getByRole('button', { name: 'Remove download: Episode' })).toBeInTheDocument()
})
