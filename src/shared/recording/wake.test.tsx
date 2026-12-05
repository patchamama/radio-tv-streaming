import { render, renderHook } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { KeepScreen } from './KeepScreen'
import { useAwake } from './wake'

const release = vi.fn(async () => {})
let lock: { released: boolean; release: () => Promise<void> }
const request = vi.fn(async () => (lock = { released: false, release }))
beforeEach(() => {
  request.mockClear()
  release.mockClear()
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } })
  usePlayer.setState({ track: null, sounding: false })
})

it('holds the screen while asked to, and takes it again at a touch when the system let go', async () => {
  const view = renderHook(({ on }) => useAwake(on), { initialProps: { on: true } })
  await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
  await Promise.resolve()
  document.dispatchEvent(new Event('pointerdown'))
  expect(request).toHaveBeenCalledTimes(1)
  lock.released = true
  document.dispatchEvent(new Event('pointerdown'))
  await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
  view.rerender({ on: false })
  expect(release).toHaveBeenCalled()
})

it('keeps the screen on while something sounds, if so chosen', async () => {
  usePrefs.setState({ keepScreen: false })
  usePlayer.setState({ sounding: true })
  const view = render(<KeepScreen />)
  expect(request).not.toHaveBeenCalled()
  usePrefs.setState({ keepScreen: true })
  await vi.waitFor(() => expect(request).toHaveBeenCalled())
  view.unmount()
})
