import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { useFilterPanel } from './shared/components/filter-panel'
import { usePrefs } from './shared/i18n/prefs'

const catalog = [
  { id: 'dlf', name: 'Deutschlandfunk', kind: 'radio', edition: 'de', category: 'news', url: 'u', homepage: 'h' },
]

beforeEach(() => {
  window.location.hash = ''
  useFilterPanel.setState({ open: false })
  usePrefs.setState({ edition: 'de', menuExpanded: true })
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
  expect(screen.getByRole('banner')).not.toHaveTextContent('Español')
  expect(screen.queryByRole('button', { name: /^Idioma:/ })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Ajustes' }))
  await userEvent.click(await screen.findByRole('button', { name: /^Idioma:/ }))
  expect(screen.getAllByRole('menuitemradio')).toHaveLength(3)
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Deutsch' }))
  expect(screen.getByRole('button', { name: /^Sprache:/ })).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('menuitemradio')).not.toBeInTheDocument()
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

it('closes the language menu with Escape', async () => {
  window.location.hash = '#settings'
  render(<App />)
  await userEvent.click(screen.getByRole('button', { name: /^Idioma:/ }))
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('menuitemradio')).not.toBeInTheDocument()
})

it('has a view that shows everything, with labelled "all" filters', async () => {
  window.location.hash = '#all'
  render(<App />)
  expect(screen.getByRole('link', { name: 'Todo' })).toHaveAttribute('aria-current', 'page')
  await userEvent.click(screen.getByRole('button', { name: 'Filtros' }))
  expect(screen.getByRole('radio', { name: 'de' })).toHaveAttribute('aria-checked', 'true')
  expect(screen.getByRole('radio', { name: 'Todas las categorías' })).toHaveAttribute('aria-checked', 'true')
  expect(screen.getByRole('radio', { name: 'Todos los tipos' })).toHaveAttribute('aria-checked', 'true')
  window.location.hash = ''
})

it('hides the filters until the filter icon is pressed, and hides them again', async () => {
  render(<App />)
  const toggle = screen.getByRole('button', { name: 'Filtros' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('radiogroup', { name: /Categor/ })).not.toBeInTheDocument()
  await userEvent.click(toggle)
  expect(screen.getByRole('radiogroup', { name: /Categor/ })).toBeInTheDocument()
  await userEvent.click(toggle)
  expect(screen.queryByRole('radiogroup', { name: /Categor/ })).not.toBeInTheDocument()
})

it('closes settings when its icon is pressed again', async () => {
  window.location.hash = '#tv'
  render(<App />)
  const gear = () => screen.getByRole('link', { name: 'Ajustes' })
  await userEvent.click(gear())
  await vi.waitFor(() => expect(gear()).toHaveAttribute('aria-current', 'page'))
  await userEvent.click(gear())
  await vi.waitFor(() => expect(screen.getByRole('link', { name: 'Televisión' })).toHaveAttribute('aria-current', 'page'))
  window.location.hash = ''
})

it('chooses the language of the sources in the header', async () => {
  render(<App />)
  expect(await screen.findByRole('button', { name: /Escuchar Deutschlandfunk/ })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /Idioma de las fuentes: de/ }))
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'en-GB' }))
  expect(screen.queryByRole('button', { name: /Escuchar Deutschlandfunk/ })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Idioma de las fuentes: en-GB/ })).toBeInTheDocument()
})

it('plays a random channel of the selected language', async () => {
  render(<App />)
  await screen.findByRole('button', { name: /Escuchar Deutschlandfunk/ })
  await userEvent.click(screen.getByRole('button', { name: 'Canal al azar' }))
  expect(screen.getByRole('region', { name: 'Reproductor' })).toHaveTextContent('Deutschlandfunk')
})

it('keeps sections, language, search and settings on the same sliding line when folded', () => {
  usePrefs.setState({ menuExpanded: false })
  render(<App />)
  const line = screen.getByRole('navigation').closest('.scroll-track')!
  expect(line).toContainElement(screen.getByRole('button', { name: /Idioma de las fuentes/ }))
  expect(line).toContainElement(screen.getByRole('link', { name: 'Buscar' }))
  expect(line).toContainElement(screen.getByRole('link', { name: 'Ajustes' }))
})

it('shows the menu unfolded by default and folds it into one line with its button', async () => {
  render(<App />)
  const toggle = screen.getByRole('button', { name: 'Menú en una línea' })
  expect(toggle).toHaveAttribute('aria-pressed', 'false')
  expect(screen.getByRole('navigation').closest('.scroll-track')).toBeNull()
  await userEvent.click(toggle)
  expect(screen.getByRole('button', { name: 'Menú en una línea' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('navigation').closest('.scroll-track')).not.toBeNull()
  expect(usePrefs.getState().menuExpanded).toBe(false)
})
