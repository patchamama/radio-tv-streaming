import { act, fireEvent, render, screen } from '@testing-library/react'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { useGestures } from './store'

const source = (id: string) => ({ id, name: id, kind: 'podcast', edition: 'de', category: 'news', url: `https://x.test/${id}.xml`, homepage: 'https://x.test' })
const episode = (channel: string, n: number) => ({ id: `${channel}:${n}`, sourceId: channel, title: `${channel} ${n}`, link: `https://x.test/${n}`, summary: '', audioUrl: `https://x.test/${channel}${n}.mp3`, date: `2026-01-0${n}T10:00:00Z` })

beforeEach(() => {
  window.location.hash = 'podcast'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  useGestures.setState(useGestures.getInitialState())
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json')
    ? [source('alpha'), source('beta')]
    : String(url).endsWith('feeds/de.json') ? { items: [episode('alpha', 4), episode('beta', 3), episode('alpha', 2), episode('beta', 1)] } : { items: [] })))
})
afterEach(() => vi.unstubAllGlobals())

const doubleClick = (title: string) => act(async () => {
  fireEvent.doubleClick(screen.getByRole('heading', { name: title }))
  await new Promise((done) => setTimeout(done, 10))
})
const shown = () => screen.getByRole('main').querySelector('[data-here] h3')?.textContent

it('shows, by default, the next entry of the channel that was double tapped, without playing it', async () => {
  expect(useGestures.getState().doubleTap).toBe('channel-next')
  render(<App />)
  await screen.findByRole('heading', { name: 'alpha 4' })
  await doubleClick('alpha 4')
  expect(shown()).toBe('alpha 2')
  await doubleClick('beta 3')
  expect(shown()).toBe('beta 1')
  expect(usePlayer.getState().track).toBeNull()
})

it('opens the whole channel when the page holds no further entry of it', async () => {
  render(<App />)
  await screen.findByRole('heading', { name: 'beta 1' })
  await doubleClick('beta 1')
  expect(window.location.hash).toBe('#channel/beta')
})

it('moves earlier installs that never chose a double tap to the new default', () => {
  const migrate = useGestures.persist.getOptions().migrate!
  expect(migrate({ swipeLeft: 'item-next', doubleTap: 'none' }, 0)).toMatchObject({ swipeLeft: 'item-next', doubleTap: 'channel-next' })
  expect(migrate({ doubleTap: 'play-pause' }, 0)).toMatchObject({ doubleTap: 'play-pause' })
})
