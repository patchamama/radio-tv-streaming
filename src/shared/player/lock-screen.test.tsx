import { act, render, screen, waitFor } from '@testing-library/react'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from './store'

const podcast = { id: 'alpha', name: 'Alpha', kind: 'podcast', edition: 'de', category: 'news', url: 'https://x.test/a.xml', homepage: 'https://x.test' }
const radio = (id: string) => ({ id, name: id, kind: 'radio', edition: 'de', category: 'news', url: `https://x.test/${id}.mp3`, homepage: 'https://x.test' })
const episode = (n: number) => ({ id: `alpha:${n}`, sourceId: 'alpha', title: `Episode ${n}`, link: `https://x.test/${n}`, summary: '', audioUrl: `https://x.test/${n}.mp3` })
const handlers: Record<string, ((details?: object) => void) | null> = {}

beforeEach(() => {
  window.location.hash = 'radio'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  for (const key of Object.keys(handlers)) delete handlers[key]
  Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: { setActionHandler: (action: string, handler: (() => void) | null) => (handlers[action] = handler), metadata: null } })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json')
    ? [podcast, radio('one'), radio('two'), radio('three')]
    : String(url).endsWith('channels/alpha.json') ? { items: [episode(3), episode(2), episode(1)] } : { items: [] })))
})
afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(navigator, 'mediaSession')
})

const press = (action: string) => act(async () => handlers[action]!())

it('offers the next and previous episode of the channel on the locked screen', async () => {
  render(<App />)
  await screen.findAllByRole('listitem')
  act(() => usePlayer.getState().play({ id: 'alpha:2', title: 'Episode 2', url: episode(2).audioUrl, live: false, channel: 'alpha' }))
  // Jump buttons take the place of "next" on phones, so they give way.
  await waitFor(() => expect(handlers.seekforward).toBeNull())
  await press('nexttrack')
  expect(usePlayer.getState()).toMatchObject({ track: { url: episode(1).audioUrl, channel: 'alpha' }, autoplay: true })
  // The last episode of the list offers only the way back.
  await waitFor(() => expect(handlers.nexttrack).toBeNull())
  await press('previoustrack')
  expect(usePlayer.getState().track?.url).toBe(episode(2).audioUrl)
})

it('moves between stations of the same kind while a live one plays', async () => {
  render(<App />)
  await screen.findAllByRole('listitem')
  act(() => usePlayer.getState().play({ id: 'three', title: 'three', url: radio('three').url, live: true }))
  await waitFor(() => expect(handlers.nexttrack).toBeTruthy())
  await press('nexttrack')
  expect(usePlayer.getState().track?.id).toBe('one')
  await waitFor(() => expect(handlers.previoustrack).toBeTruthy())
  await press('previoustrack')
  expect(usePlayer.getState().track?.id).toBe('three')
})
