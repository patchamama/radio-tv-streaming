import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { useOrder } from '../../shared/catalog/order'
import { usePrefs } from '../../shared/i18n/prefs'
import { useLibrary } from '../../shared/library/store'
import { usePlayer } from '../../shared/player/store'

const source = (id: string) => ({ id, name: id, kind: 'radio', edition: 'de', category: 'news', url: `https://x.test/${id}`, homepage: 'https://x.test' })
const names = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)

beforeEach(() => {
  window.location.hash = 'radio'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false, showEmpty: false })
  usePlayer.getState().stop()
  useOrder.setState({ ids: [], moving: false })
  useLibrary.setState({ favorites: {} })
  vi.stubGlobal('fetch', async (url: string) => Response.json(String(url).endsWith('sources.json') ? ['alpha', 'beta', 'gamma'].map(source) : { items: [] }))
})
afterEach(() => vi.unstubAllGlobals())

it('shows the favourite stations first, and lets the cards be moved with a button', async () => {
  render(<App />)
  await screen.findByRole('heading', { name: 'alpha' })
  expect(names().slice(0, 3)).toEqual(['alpha', 'beta', 'gamma'])
  await userEvent.click(screen.getByRole('button', { name: 'Favorite: gamma' }))
  expect(names().slice(0, 3)).toEqual(['gamma', 'alpha', 'beta'])
  expect(screen.queryByRole('button', { name: 'Move later: alpha' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Arrange cards' }))
  await userEvent.click(screen.getByRole('button', { name: 'Move later: alpha' }))
  expect(names().slice(0, 3)).toEqual(['gamma', 'beta', 'alpha'])
  // A favourite does not go below the others.
  expect(screen.getByRole('button', { name: 'Move later: gamma' })).toBeDisabled()
  await userEvent.click(screen.getByRole('button', { name: 'Done arranging' }))
  expect(screen.queryByRole('button', { name: 'Move later: alpha' })).not.toBeInTheDocument()
})
