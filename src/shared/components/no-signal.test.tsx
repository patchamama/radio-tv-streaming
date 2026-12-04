import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { App } from '../../App'
import catalog from '../../../public/data/sources.json'
import { usePrefs } from '../i18n/prefs'
import { neighboursOf } from '../player/neighbours'
import { usePlayer } from '../player/store'
import type { Source } from '../types'

const channel = (id: string, more: object = {}) => ({ id, name: id, kind: 'tv', edition: 'de', category: 'news', url: `https://x.test/${id}.mp4`, homepage: `https://${id}.test/`, ...more })
const sources = [channel('one'), channel('gone', { noSignal: true, library: { type: 'feed', key: 'videos' } }), channel('two')] as Source[]

beforeEach(() => {
  window.location.hash = 'tv'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json') ? sources : { items: [] })))
})
afterEach(() => vi.unstubAllGlobals())

it('keeps a channel without live signal, offering its videos and official page instead of playing', async () => {
  render(<App />)
  const card = within((await screen.findByRole('heading', { name: 'gone' })).closest('li')!)
  expect(card.getByText('No live signal: this channel is no longer broadcast')).toBeInTheDocument()
  expect(card.queryByRole('button', { name: 'Watch gone' })).not.toBeInTheDocument()
  expect(card.queryByText('LIVE')).not.toBeInTheDocument()
  expect(card.getByRole('link', { name: 'Watch its videos' })).toHaveAttribute('href', '#mediathek/gone')
  expect(card.getByRole('link', { name: 'Website: gone' })).toHaveAttribute('href', 'https://gone.test/')
})

it('skips it when going to the next channel', async () => {
  expect(await neighboursOf({ id: 'one', title: 'one', url: 'https://x.test/one.mp4', live: true }, sources, 'de')).toMatchObject({ next: { id: 'two' } })
})

it('offers the official page when a channel cannot be played', async () => {
  render(<App />)
  const play = await screen.findByRole('button', { name: 'Watch one' })
  act(() => void fireEvent.click(play))
  const video = () => document.querySelector('video')!
  await act(async () => void fireEvent.error(video()))
  await act(async () => void fireEvent.error(video()))
  const alert = screen.getByRole('alert')
  expect(within(alert).getByRole('link', { name: 'Open the official page' })).toHaveAttribute('href', 'https://one.test/')
})

it('lists the German DW channel as without live signal, with its videos in German', () => {
  expect((catalog as Source[]).find((s) => s.id === 'dw-de')).toMatchObject({ noSignal: true, library: { type: 'feed', key: 'yt-dwde' } })
})
