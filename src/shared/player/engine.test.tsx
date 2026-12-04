import { act, render } from '@testing-library/react'
import { MediaPlayer } from './MediaPlayer'
import { usePlayer } from './store'

const loaded = vi.fn()
let fail: (event: string, data: { fatal: boolean }) => void = () => {}
vi.mock('hls.js', () => ({
  default: class {
    static Events = { ERROR: 'error' }
    static isSupported = () => true
    on = (_: string, handler: typeof fail) => void (fail = handler)
    loadSource = loaded
    attachMedia = () => {}
    destroy = () => {}
  },
}))

const tv = { id: 'tv', title: 'TV', url: 'https://x.test/live.m3u8', live: true, video: true }
const browser = (vendor: string) => vi.spyOn(navigator, 'vendor', 'get').mockReturnValue(vendor)
const settle = () => act(() => new Promise((done) => setTimeout(done, 30)))

beforeEach(() => {
  loaded.mockClear()
  vi.stubGlobal('MediaSource', class {})
  usePlayer.setState({ autoplay: false, track: tv })
  vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('maybe')
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('plays live television with the player that lets one go back, also where the browser could do it alone', async () => {
  browser('Google Inc.')
  render(<MediaPlayer track={tv} />)
  await settle()
  expect(loaded).toHaveBeenCalledWith(tv.url)
})

it('leaves it to Apple browsers, whose own player goes back', async () => {
  browser('Apple Computer, Inc.')
  render(<MediaPlayer track={tv} />)
  await settle()
  expect(loaded).not.toHaveBeenCalled()
  expect(document.querySelector('video')!.getAttribute('src')).toBe(tv.url)
})

it('falls back to the browser player when the other one cannot read the stream', async () => {
  browser('Google Inc.')
  render(<MediaPlayer track={tv} />)
  await settle()
  await act(async () => fail('error', { fatal: true }))
  await settle()
  expect(document.querySelector('video')!.getAttribute('src')).toBe(tv.url)
})
