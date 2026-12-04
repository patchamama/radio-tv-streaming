import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { playerElement } from '../player/element'
import { usePlayer } from '../player/store'
import { useGestures } from './store'

const source = (id: string, kind: string) => ({ id, name: id, kind, edition: 'de', category: 'news', url: `https://x.test/${id}.mp3`, homepage: 'https://x.test' })
const news = (n: number) => ({ id: `n:${n}`, sourceId: 'paper', title: `Story ${n}`, link: `https://x.test/${n}`, summary: '' })

beforeEach(() => {
  window.location.hash = 'radio'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  usePlayer.getState().stop()
  useGestures.setState({ swipeLeft: 'item-next', swipeRight: 'item-prev', doubleTap: 'play-pause' })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json')
    ? [source('one', 'radio'), source('two', 'radio'), source('three', 'radio'), source('paper', 'news')]
    : String(url).endsWith('feeds/de.json') ? { items: [news(1), news(2)] } : {})))
})
afterEach(() => vi.unstubAllGlobals())

const tap = (target: Element, x = 200, y = 300) => {
  fireEvent.touchStart(target, { touches: [{ clientX: x, clientY: y }] })
  fireEvent.touchEnd(target, { changedTouches: [{ clientX: x, clientY: y }] })
}
const swipe = (from: number, to: number) =>
  act(async () => {
    const main = screen.getByRole('main')
    fireEvent.touchStart(main, { touches: [{ clientX: from, clientY: 300 }] })
    fireEvent.touchEnd(main, { changedTouches: [{ clientX: to, clientY: 300 }] })
  })

it('plays the next or previous channel of the page', async () => {
  render(<App />)
  await screen.findByRole('button', { name: 'Listen to one' }).catch(() => screen.findAllByRole('listitem'))
  await swipe(300, 100)
  expect(usePlayer.getState().track?.id).toBe('one')
  await swipe(300, 100)
  expect(usePlayer.getState().track?.id).toBe('two')
  await swipe(100, 300)
  expect(usePlayer.getState().track?.id).toBe('one')
  await swipe(100, 300)
  expect(usePlayer.getState().track?.id).toBe('one')
  expect(window.location.hash).toBe('#radio')
})

it('moves from story to story where there is nothing to play', async () => {
  window.location.hash = 'news'
  render(<App />)
  await screen.findByRole('heading', { name: 'Story 2' })
  const marked = () => screen.getByRole('main').querySelector('[data-here] h3')?.textContent
  await swipe(300, 100)
  expect(marked()).toBe('Story 1')
  await swipe(300, 100)
  expect(marked()).toBe('Story 2')
  await swipe(100, 300)
  expect(marked()).toBe('Story 1')
})

it('runs the double tap action once, and not on buttons', async () => {
  render(<App />)
  await screen.findAllByRole('listitem')
  const element = document.createElement('audio')
  const play = vi.spyOn(element, 'play').mockResolvedValue()
  playerElement.current = element
  const main = screen.getByRole('main')
  await act(async () => {
    tap(main)
    tap(main)
    fireEvent.doubleClick(main)
  })
  expect(play).toHaveBeenCalledTimes(1)
  await act(async () => {
    const button = within(main).getAllByRole('button')[0]
    tap(button)
    tap(button)
  })
  expect(play).toHaveBeenCalledTimes(1)
  playerElement.current = null
})

it('is programmed in the settings', async () => {
  window.location.hash = 'settings'
  render(<App />)
  await userEvent.selectOptions(screen.getByLabelText('Swipe left'), 'section-next')
  await userEvent.selectOptions(screen.getByLabelText('Double tap or double click'), 'random')
  expect(useGestures.getState()).toMatchObject({ swipeLeft: 'section-next', doubleTap: 'random' })
})
