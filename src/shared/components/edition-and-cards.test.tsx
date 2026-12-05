import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { ItemCard } from './ItemCard'
import type { FeedItem } from '../types'

const source = (id: string, kind: string, edition: string) => ({ id, name: id, kind, edition, category: 'news', url: `https://x.test/${id}`, homepage: 'https://x.test' })
const sources = [source('radio-de', 'radio', 'de'), source('tv-de', 'tv', 'de'), source('radio-cu', 'radio', 'es-CU')]
const fetched = vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json') ? sources : { items: [] }))
const nav = () => within(screen.getAllByRole('navigation')[0])
const change = (edition: 'de' | 'es-CU') => act(async () => {
  usePrefs.setState({ edition })
  await new Promise((done) => setTimeout(done, 20))
})

beforeEach(() => {
  window.location.hash = 'tv'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false, showEmpty: false })
  usePlayer.getState().stop()
  fetched.mockClear()
  vi.stubGlobal('fetch', fetched)
})
afterEach(() => vi.unstubAllGlobals())

it('refreshes everything for another language and leaves a section that has nothing in it', async () => {
  render(<App />)
  await screen.findByRole('heading', { name: 'tv-de' })
  expect(nav().getByRole('link', { name: 'TV' })).toBeInTheDocument()
  const before = fetched.mock.calls.filter(([url]) => String(url).endsWith('sources.json')).length
  await change('es-CU')
  expect(window.location.hash).toBe('#all')
  expect(nav().queryByRole('link', { name: 'TV' })).not.toBeInTheDocument()
  expect(await screen.findByRole('heading', { name: 'radio-cu' })).toBeInTheDocument()
  expect(fetched.mock.calls.filter(([url]) => String(url).endsWith('sources.json')).length).toBeGreaterThan(before)
})

it('forgets what was typed to filter the list of the former language', async () => {
  window.location.hash = 'radio'
  render(<App />)
  await screen.findByRole('heading', { name: 'radio-de' })
  await userEvent.click(screen.getAllByRole('button', { name: /^Filters:/ })[0])
  await userEvent.type(screen.getByRole('searchbox', { name: 'Filter by name' }), 'radio-de')
  await change('es-CU')
  expect(await screen.findByRole('heading', { name: 'radio-cu' })).toBeInTheDocument()
})

it('can show the sections without content, if chosen in the settings', async () => {
  window.location.hash = 'settings'
  render(<App />)
  await screen.findByRole('link', { name: 'Radio' })
  await change('es-CU')
  await vi.waitFor(() => expect(nav().queryByRole('link', { name: 'TV' })).not.toBeInTheDocument())
  await userEvent.click(screen.getByRole('checkbox', { name: 'Show sections without content' }))
  expect(nav().getByRole('link', { name: 'TV' })).toBeInTheDocument()
})

it('gives a card without picture an empty one, to stand evenly beside those that have it', () => {
  const item = (id: string, image?: string): FeedItem => ({ id, sourceId: 's', title: id, link: 'https://x.test', summary: '', image })
  render(<ul className="cards"><ItemCard item={item('with', 'https://x.test/a.jpg')} sourceName="S" /><ItemCard item={item('without')} sourceName="S" /></ul>)
  const [first, second] = screen.getAllByRole('listitem')
  expect(first.querySelector('img.card-image.has-picture')).not.toBeNull()
  expect(second.querySelector('.card-image.card-blank')).toHaveAttribute('aria-hidden', 'true')
})
