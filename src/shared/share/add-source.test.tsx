import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { alive, useLibrary } from '../library/store'
import { usePlayer } from '../player/store'
import type { Source } from '../types'
import { parseShared, shareUrl } from './link'
import { withSource } from './origin'

const listed: Source = { id: 'known', name: 'Known', kind: 'radio', edition: 'de', category: 'news', url: 'https://x.test/known.mp3', homepage: 'https://x.test' }
const show: Source = { id: 'custom-1', name: 'My show', kind: 'podcast', edition: 'es-CU', category: 'culture', url: 'https://feeds.test/show.xml', homepage: 'https://x.test/show' }

const open = (search: string) => window.history.replaceState(null, '', search)
const openShared = (item: Parameters<typeof shareUrl>[0]) => open(new URL(shareUrl(item)).search)
const added = () => alive(useLibrary.getState().sources)

beforeEach(() => {
  open('/')
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  useLibrary.setState(useLibrary.getInitialState())
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json') ? [listed] : { items: [] })))
})
afterEach(() => {
  open('/')
  vi.unstubAllGlobals()
})

it('describes the source an element comes from in its link', () => {
  const item = withSource({ title: 'Episode', url: 'https://x.test/1.mp3', channel: 'custom-1' }, [show])
  expect(parseShared(new URL(shareUrl(item)).search)).toMatchObject({ kind: 'podcast', feed: show.url, source: 'My show', edition: 'es-CU', category: 'culture' })
})

it('does not give away an address that carries a key', () => {
  for (const url of ['https://feeds.test/a.xml?token=abc', 'https://me:pw@feeds.test/a.xml', 'https://feeds.test/a.xml?auth_key=1']) {
    expect(withSource({ title: 'E', channel: 'custom-1' }, [{ ...show, url }]).feed).toBeUndefined()
  }
})

it('ignores a source description that makes no sense', () => {
  const read = parseShared('?share=1&title=x&url=https://x.test/a.mp3&kind=virus&edition=xx&category=yy&feed=http://x.test/f')
  expect(read).toEqual({ title: 'x', url: 'https://x.test/a.mp3' })
})

it('adds an unknown source to the personal ones, once and only when asked', async () => {
  openShared(withSource({ title: 'Episode', url: 'https://x.test/1.mp3', channel: 'custom-1', page: 'https://x.test/1' }, [show]))
  render(<App />)
  const main = within(screen.getByRole('main'))
  const button = await main.findByRole('button', { name: 'Add to my sources: My show' })
  expect(added()).toEqual([])
  await userEvent.click(button)
  expect(added()).toMatchObject([{ name: 'My show', kind: 'podcast', url: show.url, edition: 'es-CU', category: 'culture', cors: true }])
  expect(main.queryByRole('button', { name: /Add to my sources/ })).not.toBeInTheDocument()
  await act(() => userEvent.click(main.getByRole('link', { name: 'Added. See it in your sources' })))
  expect(window.location.hash).toBe('#podcast')
  expect(usePrefs.getState().edition).toBe('es-CU')
})

it('adds a shared live station that is not listed', async () => {
  openShared({ title: 'Far radio', url: 'https://x.test/far.mp3', live: true })
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Add to my sources: Far radio' }))
  expect(added()).toMatchObject([{ name: 'Far radio', kind: 'radio', url: 'https://x.test/far.mp3', edition: 'de' }])
})

it('offers nothing for a source the app already has', async () => {
  openShared({ title: 'Known', url: listed.url, live: true })
  render(<App />)
  await screen.findByRole('heading', { name: 'Known' })
  await act(() => new Promise((done) => setTimeout(done, 20)))
  expect(screen.queryByRole('button', { name: /Add to my sources/ })).not.toBeInTheDocument()
})
