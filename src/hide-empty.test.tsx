import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { useFilterPanel } from './shared/components/filter-panel'
import { usePrefs } from './shared/i18n/prefs'

const base = { category: 'news', homepage: 'h' }
let catalog: object[] = []

beforeEach(() => {
  window.location.hash = ''
  useFilterPanel.setState({ open: true })
  usePrefs.setState({ lang: 'es', edition: 'de', menuExpanded: true })
  catalog = [
    { ...base, id: 'dlf', name: 'Deutschlandfunk', kind: 'radio', edition: 'de', url: 'u1' },
    { ...base, id: 'npr', name: 'NPR TV', kind: 'tv', edition: 'en-US', url: 'u2' },
  ]
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(catalog))))
})
afterEach(() => vi.unstubAllGlobals())

const nav = (name: string) => screen.queryByRole('link', { name })

it('shows only the menu icons of channels that exist in the chosen language', async () => {
  render(<App />)
  await waitFor(() => expect(nav('Noticias')).not.toBeInTheDocument())
  expect(nav('Televisión')).not.toBeInTheDocument()
  expect(nav('Podcasts')).not.toBeInTheDocument()
  expect(nav('Radio')).toBeInTheDocument()
})

it('offers no level and no empty category when no source has them', async () => {
  render(<App />)
  await screen.findByText('Deutschlandfunk')
  expect(screen.queryByRole('combobox', { name: /Nivel/ })).not.toBeInTheDocument()
  const categories = screen.getByRole('radiogroup', { name: 'Categoría' })
  expect(categories.querySelectorAll('[role=radio]')).toHaveLength(2)
})

it('offers only the levels that have a source', async () => {
  catalog.push({ ...base, id: 'dw', name: 'DW lernen', kind: 'radio', edition: 'de', url: 'u3', levels: ['B1'] })
  render(<App />)
  const select = await screen.findByRole('combobox', { name: /Nivel/ })
  expect([...select.querySelectorAll('option')].map((o) => o.value)).toEqual(['', 'B1'])
  await userEvent.selectOptions(select, 'B1')
  expect(screen.queryByText('Deutschlandfunk')).not.toBeInTheDocument()
})
