import { act, fireEvent, render, screen } from '@testing-library/react'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { useGestures } from './store'

const source = { id: 'alpha', name: 'Alpha', kind: 'podcast', edition: 'de', category: 'news', url: 'https://x.test/a.xml', homepage: 'https://x.test' }
const radio = (id: string) => ({ id, name: id, kind: 'radio', edition: 'de', category: 'news', url: `https://x.test/${id}.mp3`, homepage: 'https://x.test' })
const episode = (n: number) => ({ id: `alpha:${n}`, sourceId: 'alpha', title: `Episode ${n}`, link: `https://x.test/${n}`, summary: '', audioUrl: `https://x.test/${n}.mp3` })
const track = (n: number) => ({ id: `alpha:${n}`, title: `Episode ${n}`, url: `https://x.test/${n}.mp3`, live: false, channel: 'alpha' })

beforeEach(() => {
  window.location.hash = 'radio'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  useGestures.setState(useGestures.getInitialState())
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json')
    ? [source, radio('one'), radio('two')]
    : String(url).endsWith('channels/alpha.json') ? { items: [episode(3), episode(2), episode(1)] } : { items: [] })))
})
afterEach(() => vi.unstubAllGlobals())

const doubleClick = () => act(async () => {
  fireEvent.doubleClick(screen.getByRole('main'))
  await new Promise((done) => setTimeout(done, 20))
})

it('plays, by default, the next entry of the channel being heard, from any page', async () => {
  expect(useGestures.getState().doubleTap).toBe('channel-play')
  render(<App />)
  await screen.findAllByRole('listitem')
  act(() => usePlayer.getState().play(track(3)))
  await doubleClick()
  expect(usePlayer.getState().track).toMatchObject({ url: track(2).url, title: 'Episode 2', subtitle: 'Alpha', channel: 'alpha' })
  await doubleClick()
  await doubleClick()
  expect(usePlayer.getState().track?.url).toBe(track(1).url)
})

it('plays the next card when what sounds belongs to no channel', async () => {
  render(<App />)
  await screen.findAllByRole('listitem')
  await doubleClick()
  expect(usePlayer.getState().track?.id).toBe('one')
  await doubleClick()
  expect(usePlayer.getState().track?.id).toBe('two')
})

it('moves earlier defaults of the double tap to the new one', () => {
  const migrate = useGestures.persist.getOptions().migrate!
  expect(migrate({ doubleTap: 'none' }, 0)).toMatchObject({ doubleTap: 'channel-play' })
  expect(migrate({ doubleTap: 'channel-next' }, 1)).toMatchObject({ doubleTap: 'channel-play' })
  expect(migrate({ doubleTap: 'random' }, 1)).toMatchObject({ doubleTap: 'random' })
})
