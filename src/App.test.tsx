import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { usePrefs } from './shared/i18n/prefs'

const catalog = [
  { id: 'dlf', name: 'Deutschlandfunk', kind: 'radio', edition: 'de', category: 'news', url: 'u', homepage: 'h' },
]

beforeEach(() => {
  usePrefs.setState({ lang: 'es' })
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(catalog))))
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
})

it('shows the app version in the banner', () => {
  render(<App />)
  expect(screen.getByRole('banner')).toHaveTextContent(`v${__APP_VERSION__}`)
})

it('switches the interface language', async () => {
  render(<App />)
  await userEvent.click(screen.getByRole('radio', { name: 'Deutsch' }))
  expect(screen.getByRole('radiogroup', { name: 'Sprache' })).toBeInTheDocument()
})

it('lists live radio and plays the chosen station', async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: /Escuchar Deutschlandfunk/ }))
  expect(screen.getByRole('region', { name: 'Reproductor' })).toHaveTextContent('Deutschlandfunk')
})

it('keeps settings behind a gear in the header and search behind a magnifier', () => {
  render(<App />)
  expect(screen.getByRole('link', { name: 'Ajustes' })).toHaveAttribute('href', '#settings')
  expect(screen.getByRole('link', { name: 'Buscar' }).querySelector('svg')).toBeInTheDocument()
})

it.each([
  ['icons', true, 1],
  ['text', false, 0],
  ['both', false, 1],
] as const)('shows menus in %s mode', (display, hidden, icons) => {
  usePrefs.setState({ display })
  render(<App />)
  const link = screen.getByRole('link', { name: 'Radio' })
  expect(link.querySelector('.sr-only') !== null).toBe(hidden)
  expect(link.querySelectorAll('svg')).toHaveLength(icons)
})
