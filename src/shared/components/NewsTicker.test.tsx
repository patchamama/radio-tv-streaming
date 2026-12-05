import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { NewsTicker } from './NewsTicker'

const sources = [
  { id: 'n-de', name: 'Tagesschau', kind: 'news', edition: 'de', category: 'news', url: 'https://x.test/de', homepage: 'https://x.test/' },
  { id: 'r-es', name: 'Radio', kind: 'radio', edition: 'es-ES', category: 'news', url: 'https://x.test/radio-es', homepage: 'https://x.test/' },
  { id: 'n-es', name: 'El Pais', kind: 'news', edition: 'es-ES', category: 'news', url: 'https://x.test/es', homepage: 'https://x.test/' },
]
const item = (sourceId: string, n: number, title: string) => ({ id: `${sourceId}${n}`, sourceId, title, summary: '', link: `https://x.test/${sourceId}/${n}`, date: `2026-01-0${n}T10:00:00Z` })
const feeds: Record<string, unknown> = {
  'de.json': { items: [item('n-de', 1, 'Erste Meldung'), item('n-de', 2, 'Zweite Meldung')] },
  'es-ES.json': { items: [item('n-es', 1, 'Primera noticia')] },
}

const show = (url = 'https://x.test/other') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NewsTicker track={{ id: 't', title: 't', url, live: true }} />
    </QueryClientProvider>,
  )

beforeEach(() => {
  usePrefs.setState({ lang: 'en', edition: 'de', ticker: true, tickerSpeed: 'normal' })
  vi.stubGlobal('fetch', vi.fn(async (input: string) => {
    const name = String(input).split('/').pop()!.split('?')[0]
    return new Response(JSON.stringify(name === 'sources.json' ? sources : (feeds[name] ?? { items: [] })))
  }))
})
afterEach(() => vi.unstubAllGlobals())

it('runs the latest headlines of the selected language on two lines, linking to each article', async () => {
  show()
  const link = await screen.findByRole('link', { name: 'Zweite Meldung' })
  expect(link).toHaveAttribute('href', 'https://x.test/n-de/2')
  expect(screen.getAllByRole('list')).toHaveLength(2)
  expect(screen.getByRole('link', { name: 'Erste Meldung' })).toBeInTheDocument()
})

it('follows the language of what is being played', async () => {
  show('https://x.test/radio-es')
  expect(await screen.findByRole('link', { name: 'Primera noticia' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Erste Meldung' })).not.toBeInTheDocument()
})

it('moves faster or slower as chosen and can be paused', async () => {
  const seconds = () => parseFloat(screen.getAllByRole('list')[0].parentElement!.style.animationDuration)
  usePrefs.setState({ tickerSpeed: 'slow' })
  const first = show()
  await screen.findByRole('link', { name: 'Zweite Meldung' })
  const slow = seconds()
  first.unmount()
  usePrefs.setState({ tickerSpeed: 'fast' })
  show()
  await screen.findByRole('link', { name: 'Zweite Meldung' })
  expect(seconds()).toBeLessThan(slow)
  await userEvent.click(screen.getByRole('button', { name: 'Pause headlines' }))
  expect(screen.getByRole('button', { name: 'Pause headlines' })).toHaveAttribute('aria-pressed', 'true')
})

it('shows nothing and loads nothing when switched off', () => {
  usePrefs.setState({ ticker: false })
  const { container } = show()
  expect(container).toBeEmptyDOMElement()
  expect(fetch).not.toHaveBeenCalled()
})

const pointer = (element: Element, type: string, pointerType: string, init: object = {}) =>
  act(() => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, ...init })
    Object.defineProperty(event, 'pointerType', { value: pointerType })
    element.dispatchEvent(event)
  })

it('shows the whole headline as a note above the mouse resting on it', async () => {
  show()
  const link = await screen.findByRole('link', { name: 'Zweite Meldung' })
  pointer(link, 'pointerover', 'mouse', { clientX: 200, clientY: 500 })
  expect(screen.getByRole('tooltip')).toHaveTextContent('Zweite Meldung')
  pointer(link, 'pointerout', 'mouse')
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})

it('on a phone shows the touched headline in a small window, where touching it opens the article', async () => {
  show()
  const link = await screen.findByRole('link', { name: 'Zweite Meldung' })
  pointer(link, 'pointerdown', 'touch')
  const opened = fireEvent.click(link)
  expect(opened).toBe(false)
  const window_ = screen.getByRole('dialog', { name: 'Headlines' })
  expect(within(window_).getByRole('link', { name: 'Zweite Meldung' })).toHaveAttribute('href', 'https://x.test/n-de/2')
  await userEvent.click(within(window_).getByRole('button', { name: 'Close' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('gives neighbouring headlines their own look, also across the two lines', async () => {
  feeds['de.json'] = { items: [1, 2, 3, 4, 5, 6, 7].map((n) => item('n-de', n, `Meldung ${n}`)) }
  show()
  await screen.findByRole('link', { name: 'Meldung 7' })
  const lines = screen.getAllByRole('list').map((list) => [...list.querySelectorAll('li')].map((li) => li.className))
  for (const tones of lines) tones.forEach((tone, i) => expect(tone).not.toBe(tones[i - 1]))
  lines[0].forEach((tone, i) => expect(tone).not.toBe(lines[1][i]))
  expect(new Set(lines.flat()).size).toBeGreaterThanOrEqual(4)
})
