import { act, render, screen, within } from '@testing-library/react'
import { App } from './App'
import { usePrefs } from './shared/i18n/prefs'

const catalog = [{ id: 'dlf', name: 'Deutschlandfunk', kind: 'radio', edition: 'de', category: 'news', url: 'u', homepage: 'h' }]
let width = 1200
const watchers = new Set<() => void>()

beforeEach(() => {
  window.location.hash = ''
  usePrefs.setState({ edition: 'de', menuExpanded: true, lang: 'en', display: 'auto' })
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(catalog)))
  vi.stubGlobal('ResizeObserver', class {
    seen: () => void
    constructor(seen: () => void) {
      this.seen = seen
    }
    observe() {
      watchers.add(this.seen)
    }
    disconnect() {
      watchers.delete(this.seen)
    }
  })
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get(this: HTMLElement) {
    return this.tagName === 'HEADER' ? width : 0
  } })
})
afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth')
  watchers.clear()
  vi.unstubAllGlobals()
})

const resize = (to: number) => act(() => ((width = to), watchers.forEach((seen) => seen())))
const label = () => within(screen.getByRole('banner')).getByText('Radio')

it('turns the menu into the one of phones when its room gets narrow, and back', async () => {
  width = 1200
  render(<App />)
  await screen.findByRole('link', { name: 'Radio' })
  const banner = screen.getByRole('banner')
  expect(label()).not.toHaveClass('sr-only')
  resize(420)
  expect(label()).toHaveClass('sr-only')
  expect(banner).toHaveAttribute('data-narrow')
  // The menu takes a line of its own under the name, instead of a column beside it.
  expect(banner.querySelector('.menu-open')!.parentElement).not.toHaveClass('md:flex-1')
  resize(900)
  expect(label()).toHaveClass('sr-only')
  resize(1100)
  expect(label()).not.toHaveClass('sr-only')
  expect(banner).not.toHaveAttribute('data-narrow')
  expect(banner.querySelector('.menu-open')!.parentElement).toHaveClass('md:flex-1')
})

it('keeps what was chosen for the labels', async () => {
  usePrefs.setState({ display: 'both' })
  width = 420
  render(<App />)
  await screen.findByRole('link', { name: 'Radio' })
  expect(label()).not.toHaveClass('sr-only')
})
