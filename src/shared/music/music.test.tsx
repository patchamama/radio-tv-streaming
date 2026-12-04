import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { useAlarm } from '../alarm/store'
import { usePrefs } from '../i18n/prefs'
import { offlineUrl } from '../offline/downloads'
import { canDownload } from '../offline/saved'
import { neighboursOf } from '../player/neighbours'
import { usePlayer } from '../player/store'
import { songTrack, useMusic } from './store'

const kept = new Map<string, Map<string, unknown>>()
const file = (name: string, type = 'audio/mpeg') => new File(['abc'], name, { type })

beforeEach(() => {
  window.location.hash = 'radio'
  kept.clear()
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  useMusic.setState({ songs: [] })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  URL.createObjectURL = vi.fn(() => 'blob:song')
  URL.revokeObjectURL = vi.fn()
  vi.stubGlobal('caches', {
    open: async (name: string) => {
      const box = kept.get(name) ?? new Map<string, unknown>()
      kept.set(name, box)
      return {
        put: async (url: string, res: unknown) => void box.set(url, res),
        match: async (url: string) => (box.has(url) ? new Response('abc') : undefined),
        delete: async (url: string) => box.delete(url),
        keys: async () => [...box.keys()].map((url) => ({ url })),
      }
    },
  })
  vi.stubGlobal('fetch', vi.fn(async () => Response.json([])))
})
afterEach(() => vi.unstubAllGlobals())

it('opens files of the device from the radio page, keeps them and plays the first', async () => {
  render(<App />)
  await userEvent.upload(screen.getByLabelText('Open music files'), [file('02 second.mp3'), file('01 first.mp3'), file('cover.jpg', 'image/jpeg')])
  await screen.findByRole('button', { name: 'Pause: 01 first' }).catch(() => null)
  expect(useMusic.getState().songs.map((s) => s.name)).toEqual(['01 first', '02 second'])
  expect(usePlayer.getState().track).toMatchObject({ title: '01 first', live: false })
  expect(kept.get('rg-music')!.size).toBe(2)
  expect(await offlineUrl(usePlayer.getState().track!.url)).toBe('blob:song')
  expect(screen.getByRole('button', { name: 'Play 02 second' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /^Share: 01/ })).not.toBeInTheDocument()
  expect(canDownload(usePlayer.getState().track!)).toBe(false)
})

it('stays folded after the stations while there is no music, and opens with it', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json')
    ? [{ id: 'one', name: 'one', kind: 'radio', edition: 'de', category: 'news', url: 'https://x.test/one.mp3', homepage: 'https://x.test' }]
    : { items: [] })))
  render(<App />)
  await screen.findByRole('button', { name: 'Listen to one' })
  const card = screen.getByRole('region', { name: 'My music' })
  const fold = card.querySelector('details')!
  expect(fold).not.toHaveAttribute('open')
  expect(document.querySelector('main ul.cards')!.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  await act(() => useMusic.getState().add([file('a.mp3')]))
  expect(fold).toHaveAttribute('open')
  const title = () => screen.getByText('My music (1)', { selector: 'summary' })
  await userEvent.click(title())
  expect(fold).not.toHaveAttribute('open')
  await userEvent.click(title())
  expect(fold).toHaveAttribute('open')
})

it('offers to open a whole folder and does not copy a song twice', async () => {
  render(<App />)
  const folder = screen.getByLabelText('Open a music folder')
  expect(folder).toHaveAttribute('webkitdirectory')
  await act(() => useMusic.getState().add([file('a.mp3')]))
  await act(() => useMusic.getState().add([file('a.mp3'), file('b.ogg', '')]))
  expect(useMusic.getState().songs.map((s) => s.name)).toEqual(['a', 'b'])
})

it('repeats a song sounding as alarm until it is dismissed', async () => {
  render(<App />)
  await act(() => useMusic.getState().add([file('a.mp3')]))
  const track = songTrack(useMusic.getState().songs[0])
  act(() => {
    useAlarm.setState({ ringing: track })
    usePlayer.getState().play(track)
  })
  const audio = () => document.querySelector('audio')!
  await act(async () => void fireEvent.play(audio()))
  expect(audio().loop).toBe(true)
  await userEvent.click(screen.getByRole('button', { name: 'Play' }))
  expect(audio().loop).toBe(false)
})

it('goes through the songs, and removes them with their copies', async () => {
  render(<App />)
  await act(() => useMusic.getState().add([file('a.mp3'), file('b.mp3')]))
  const [a, b] = useMusic.getState().songs.map(songTrack)
  expect(await neighboursOf(a, [], '')).toMatchObject({ next: { url: b.url } })
  act(() => usePlayer.getState().play(a))
  await act(() => new Promise((done) => setTimeout(done, 20)))
  await act(async () => void fireEvent.ended(document.querySelector('audio')!))
  expect(usePlayer.getState().track?.url).toBe(b.url)
  await userEvent.click(screen.getByRole('button', { name: 'Remove: a' }))
  expect(useMusic.getState().songs).toHaveLength(1)
  expect(kept.get('rg-music')!.size).toBe(1)
})
