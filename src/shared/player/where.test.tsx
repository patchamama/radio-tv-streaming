import { act, render, screen } from '@testing-library/react'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from './store'

const source = (id: string, kind: string) => ({ id, name: id, kind, edition: 'de', category: 'news', url: `https://x.test/${id}.mp3`, homepage: 'https://x.test' })

beforeEach(() => {
  window.location.hash = 'radio'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json')
    ? [source('one', 'radio'), source('show', 'podcast'), source('paper', 'news')]
    : { items: [] })))
})
afterEach(() => vi.unstubAllGlobals())

const marked = () => [...document.querySelectorAll('header a[data-playing]')].map((a) => a.getAttribute('href'))
const go = (hash: string) => act(async () => {
  window.location.hash = hash
  await new Promise((done) => setTimeout(done, 10))
})

it('keeps the menu entry of what is playing marked after moving to another one', async () => {
  render(<App />)
  await screen.findByRole('link', { name: 'Podcasts' })
  expect(marked()).toEqual([])
  act(() => usePlayer.getState().play({ id: 'one', title: 'one', url: 'https://x.test/one.mp3', live: true }))
  await go('news')
  expect(marked()).toEqual(['#radio'])
  expect(screen.getByRole('link', { name: 'Radio' })).toHaveAccessibleDescription('Playing')
  // An episode belongs to the section of its channel, wherever it was started from.
  act(() => usePlayer.getState().play({ id: 'show:1', title: 'Episode', url: 'https://x.test/1.mp3', live: false, channel: 'show' }))
  expect(marked()).toEqual(['#podcast'])
  act(() => usePlayer.getState().stop())
  expect(marked()).toEqual([])
})

it('marks the page it was chosen on when it belongs to no listed source', async () => {
  window.location.hash = 'audiobooks'
  render(<App />)
  await screen.findByRole('link', { name: 'Podcasts' })
  act(() => usePlayer.getState().play({ id: 'book:1', title: 'Chapter', url: 'https://x.test/c.mp3', live: false }))
  await go('radio')
  expect(marked()).toEqual(['#audiobooks'])
})
