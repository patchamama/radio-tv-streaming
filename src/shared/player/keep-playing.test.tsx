import { act, render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { MediaPlayer } from './MediaPlayer'
import { usePlayer } from './store'

const radio = { id: 'r', title: 'Radio', url: 'https://x.test/live.mp3', live: true }
const episode = { id: 'e', title: 'Episode', url: 'https://x.test/e.mp3', live: false }
let paused = true
let allowed = true
let plays = 0
let at = 0
let hidden = false

beforeEach(() => {
  vi.useFakeTimers()
  paused = true
  allowed = true
  plays = 0
  at = 0
  hidden = false
  usePrefs.setState({ lang: 'en', keepPlaying: true })
  usePlayer.setState({ autoplay: false })
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(() => paused)
  vi.spyOn(HTMLMediaElement.prototype, 'currentTime', 'get').mockImplementation(() => at)
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    plays++
    if (!allowed) throw new Error('NotAllowedError')
    paused = false
    this.dispatchEvent(new Event('play'))
    this.dispatchEvent(new Event('playing'))
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    paused = true
    this.dispatchEvent(new Event('pause'))
  })
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => (hidden ? 'hidden' : 'visible'))
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const wait = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000))

/** A player that has been sounding for a while. */
async function sounding(track = radio) {
  render(<MediaPlayer track={track} />)
  const el = document.querySelector('audio')!
  await act(async () => void (await el.play()))
  plays = 0
  return el
}

/** What a tablet does on its own: the sound stops without anything of the app asking. */
const stoppedByItself = (el: HTMLMediaElement) => act(() => {
  paused = true
  el.dispatchEvent(new Event('pause'))
})

const playing = async (seconds: number) => {
  for (let i = 0; i < seconds; i++) {
    at++
    await wait(1)
  }
}

it('plays again when the sound stops by itself', async () => {
  const el = await sounding()
  await stoppedByItself(el)
  await wait(2)
  expect(plays).toBe(1)
  expect(paused).toBe(false)
})

it('stays paused when the app asked for it', async () => {
  const el = await sounding()
  act(() => el.pause())
  await wait(120)
  expect(plays).toBe(0)
})

it('stays paused when the listener touched the player to pause it', async () => {
  const el = await sounding()
  act(() => void el.dispatchEvent(new Event('pointerdown', { bubbles: true })))
  await stoppedByItself(el)
  await wait(120)
  expect(plays).toBe(0)
})

// The buttons drawn by the browser report no touch to the page, only that the listener has just acted.
it('stays paused when the listener has just acted on the page', async () => {
  const el = await sounding()
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { userActivation: { isActive: true } }))
  await stoppedByItself(el)
  await wait(120)
  expect(plays).toBe(0)
  vi.unstubAllGlobals()
})

it('stays paused when paused again right after playing again', async () => {
  const el = await sounding()
  await stoppedByItself(el)
  await wait(2)
  await playing(3)
  await stoppedByItself(el)
  await wait(120)
  expect(plays).toBe(1)
})

it('keeps trying when it is refused, and says so', async () => {
  const el = await sounding()
  allowed = false
  await stoppedByItself(el)
  await wait(30)
  expect(plays).toBeGreaterThan(2)
  expect(screen.getByRole('status')).toHaveTextContent('Resuming')
  allowed = true
  await wait(60)
  expect(paused).toBe(false)
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})

it('insists little while hidden, and again when the app is looked at', async () => {
  const el = await sounding()
  allowed = false
  hidden = true
  await stoppedByItself(el)
  await wait(600)
  expect(plays).toBe(2)
  allowed = true
  hidden = false
  await act(async () => void document.dispatchEvent(new Event('visibilitychange')))
  await wait(2)
  expect(paused).toBe(false)
})

it('connects again to a broadcast that no longer moves', async () => {
  await sounding()
  await playing(30)
  expect(plays).toBe(0)
  usePlayer.setState({ autoplay: false })
  await wait(30)
  expect(plays).toBeGreaterThan(0)
})

it.each(['ended', 'error'])('connects again after a broadcast reports "%s"', async (event) => {
  const el = await sounding()
  act(() => {
    paused = true
    el.dispatchEvent(new Event(event))
  })
  await wait(5)
  expect(plays).toBeGreaterThan(0)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('leaves a finished episode finished', async () => {
  const el = await sounding(episode)
  act(() => {
    paused = true
    el.dispatchEvent(new Event('ended'))
  })
  await wait(60)
  expect(plays).toBe(0)
})

it('does nothing when switched off', async () => {
  usePrefs.setState({ keepPlaying: false })
  const el = await sounding()
  await stoppedByItself(el)
  await wait(60)
  expect(plays).toBe(0)
})
