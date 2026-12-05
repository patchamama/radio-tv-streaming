import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { VocabularyPage } from '../../features/vocabulary/VocabularyPage'
import { usePrefs } from '../i18n/prefs'
import { playerElement } from '../player/element'
import { useVocabulary, type Entry } from './store'

const entry = (id: string): Entry => ({ id, word: id, lang: 'de', into: 'es', translation: 'x', state: 'done', line: id, source: { title: 'Dlf' }, at: 0, updatedAt: 1, clip: { type: 'audio/mpeg', text: `Satz ${id}` } })

let made: HTMLAudioElement[] = []
const sounding = new Set<HTMLMediaElement>()
let player: HTMLAudioElement

beforeEach(() => {
  made = []
  sounding.clear()
  usePrefs.setState({ lang: 'en' })
  useVocabulary.setState({ study: 'review', pair: ['de', 'es'], words: { Haus: entry('Haus'), Hund: entry('Hund') } })
  vi.stubGlobal('caches', { open: async () => ({ match: async () => new Response('mp3') }) })
  vi.stubGlobal('Audio', function () {
    const el = document.createElement('audio')
    made.push(el)
    return el
  })
  URL.createObjectURL = () => 'blob:clip'
  URL.revokeObjectURL = () => {}
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    sounding.add(this)
    this.dispatchEvent(new Event('play'))
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    sounding.delete(this)
  })
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(function (this: HTMLMediaElement) {
    return !sounding.has(this)
  })
  player = document.createElement('audio')
  playerElement.current = player
})
afterEach(() => {
  playerElement.current = null
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const hear = async (word: string) => {
  await userEvent.click(screen.getByRole('button', { name: `Hear it: ${word}` }))
  await screen.findByRole('button', { name: `Stop the sound: ${word}` })
}
const stopper = (word: string) => screen.queryByRole('button', { name: `Stop the sound: ${word}` })
const end = (el: HTMLAudioElement) => act(() => {
  sounding.delete(el)
  el.onended!(new Event('ended'))
})

it('offers to stop the sound of a card while it sounds', async () => {
  render(<VocabularyPage />)
  expect(stopper('Haus')).not.toBeInTheDocument()
  await hear('Haus')
  await userEvent.click(stopper('Haus')!)
  expect(sounding.size).toBe(0)
  expect(stopper('Haus')).not.toBeInTheDocument()
})

it('makes the player wait while a card sounds, and goes on afterwards', async () => {
  void player.play()
  render(<VocabularyPage />)
  await hear('Haus')
  expect(player.paused).toBe(true)
  end(made[0])
  expect(player.paused).toBe(false)
  await hear('Haus')
  await userEvent.click(stopper('Haus')!)
  expect(player.paused).toBe(false)
})

it('leaves a paused player alone', async () => {
  render(<VocabularyPage />)
  await hear('Haus')
  end(made[0])
  expect(player.paused).toBe(true)
})

it('stops the former card when another one is played, and the player waits for the last', async () => {
  void player.play()
  render(<VocabularyPage />)
  await hear('Haus')
  await hear('Hund')
  expect(stopper('Haus')).not.toBeInTheDocument()
  expect([...sounding]).toEqual([made[1]])
  end(made[1])
  expect([...sounding]).toEqual([player])
})

it('gives way when the listener starts the player again', async () => {
  void player.play()
  render(<VocabularyPage />)
  await hear('Haus')
  act(() => void player.play())
  expect(stopper('Haus')).not.toBeInTheDocument()
  expect([...sounding]).toEqual([player])
})

it('goes on with the player when the page of the card is left', async () => {
  void player.play()
  const view = render(<VocabularyPage />)
  await hear('Haus')
  view.unmount()
  expect([...sounding]).toEqual([player])
})
