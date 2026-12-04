import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from './store'

const source = (id: string) => ({ id, name: id, kind: 'radio', edition: 'de', category: 'news', url: `https://x.test/${id}.mp3`, homepage: 'https://x.test' })

beforeEach(() => {
  window.location.hash = 'radio'
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false, playerInCard: true, playerPanel: 'normal', playerPosition: 'right' })
  usePlayer.getState().stop()
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(String(url).endsWith('sources.json') ? [source('one'), source('two')] : { items: [] })))
})
afterEach(() => {
  usePrefs.setState({ playerInCard: false })
  vi.unstubAllGlobals()
})

const player = () => screen.getByRole('region', { name: 'Player' })
const slots = () => document.querySelectorAll('[data-player-slot]')
const go = (hash: string) => act(async () => {
  window.location.hash = hash
  await new Promise((done) => setTimeout(done, 10))
})

it('shows the player on the playing card, and apart when that card is not on screen', async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Listen to one' }))
  const audio = document.querySelector('audio')
  expect(slots()).toHaveLength(1)
  expect(slots()[0].closest('li')).toHaveTextContent('one')
  expect(player()).toHaveClass('panel-inline', 'absolute')
  expect(player()).not.toHaveClass('fixed')
  expect(screen.queryByRole('group', { name: 'Player position' })).not.toBeInTheDocument()
  await go('news')
  expect(player()).not.toHaveClass('panel-inline')
  expect(player()).toHaveClass('fixed')
  await go('radio')
  expect(player()).toHaveClass('panel-inline')
  // Moving it must never start the sound again.
  expect(document.querySelector('audio')).toBe(audio)
})

it('leaves the card for the whole window when maximized and returns', async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Listen to one' }))
  await userEvent.click(screen.getByRole('button', { name: 'Maximize player' }))
  expect(player()).not.toHaveClass('panel-inline')
  await userEvent.click(screen.getByRole('button', { name: 'Normal player' }))
  expect(player()).toHaveClass('panel-inline')
})

it('is chosen in the settings and is off at first', async () => {
  expect(usePrefs.getInitialState().playerInCard).toBe(false)
  usePrefs.setState({ playerInCard: false })
  window.location.hash = 'settings'
  render(<App />)
  await userEvent.click(await screen.findByRole('checkbox', { name: 'Show the player inside the playing card' }))
  expect(usePrefs.getState().playerInCard).toBe(true)
})
