import { act, fireEvent, render, screen } from '@testing-library/react'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'

beforeEach(() => {
  window.location.hash = 'news'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json')
    ? ['radio', 'tv', 'news', 'podcast', 'youtube'].map((kind) => ({ id: kind, name: kind, kind, edition: 'de', category: 'news', url: `https://x.test/${kind}`, homepage: 'https://x.test' }))
    : { items: [] })))
})
afterEach(() => vi.unstubAllGlobals())

const swipe = (from: [number, number], to: [number, number], target: Element = screen.getByRole('main')) =>
  act(async () => {
    fireEvent.touchStart(target, { touches: [{ clientX: from[0], clientY: from[1] }] })
    fireEvent.touchEnd(target, { changedTouches: [{ clientX: to[0], clientY: to[1] }] })
    await new Promise((done) => setTimeout(done, 10))
  })

const ready = async () => {
  render(<App />)
  await screen.findByRole('link', { name: 'TV' })
}

it('moves to the next section of the menu when swiping left, and back when swiping right', async () => {
  await ready()
  await swipe([300, 300], [120, 310])
  expect(window.location.hash).toBe('#podcast')
  expect(screen.getByRole('link', { name: 'Podcasts' })).toHaveAttribute('aria-current', 'page')
  await swipe([100, 300], [290, 290])
  expect(window.location.hash).toBe('#news')
  await swipe([100, 300], [290, 290])
  expect(window.location.hash).toBe('#tv')
})

it('stays put on scrolling, short moves, system edges and the ends of the menu', async () => {
  await ready()
  await swipe([300, 300], [260, 300])
  await swipe([300, 500], [200, 100])
  await swipe([8, 300], [250, 300])
  expect(window.location.hash).toBe('#news')
  await act(async () => {
    window.location.hash = 'all'
  })
  await swipe([100, 300], [300, 300])
  expect(window.location.hash).toBe('#all')
})

it('leaves alone what moves sideways on its own', async () => {
  await ready()
  const main = screen.getByRole('main')
  const field = main.appendChild(document.createElement('input'))
  const row = main.appendChild(document.createElement('div'))
  row.style.overflowX = 'auto'
  Object.defineProperties(row, { scrollWidth: { value: 900 }, clientWidth: { value: 300 } })
  await swipe([300, 300], [100, 300], field)
  await swipe([300, 300], [100, 300], row)
  expect(window.location.hash).toBe('#news')
})
