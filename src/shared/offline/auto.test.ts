import { usePlayer } from '../player/store'
import { useOnline } from './online'
import { useSaved, watchAutoSave } from './saved'

const files = new Map<string, Response>()
const track = (n: number) => ({ id: `t${n}`, title: `T${n}`, url: `https://x.test/${n}.mp3`, live: false })
let size = '3'

beforeEach(() => {
  vi.useFakeTimers()
  files.clear()
  size = '3'
  usePlayer.setState({ track: null, autoplay: false })
  useOnline.setState({ online: true })
  useSaved.setState({ items: {}, saving: {}, auto: true })
  vi.stubGlobal('fetch', vi.fn(async () => new Response('abc', { headers: { 'content-length': size } })))
  vi.stubGlobal('caches', {
    open: async () => ({
      put: async (url: string, res: Response) => void files.set(url, res),
      match: async (url: string) => files.get(url),
      delete: async (url: string) => files.delete(url),
      keys: async () => [...files.keys()].map((url) => ({ url })),
    }),
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const listen = async (n: number) => {
  usePlayer.getState().play(track(n))
  await vi.advanceTimersByTimeAsync(6000)
}

it('keeps what is being played, without pinning it', async () => {
  const stop = watchAutoSave()
  await listen(1)
  expect(files.has(track(1).url)).toBe(true)
  expect(useSaved.getState().items[track(1).url].pinned).toBe(false)
  stop()
})

it('keeps nothing when skipped at once, switched off, offline or too large', async () => {
  const stop = watchAutoSave()
  usePlayer.getState().play(track(1))
  await vi.advanceTimersByTimeAsync(1000)
  usePlayer.getState().stop()
  await vi.advanceTimersByTimeAsync(6000)
  useSaved.setState({ auto: false })
  await listen(2)
  useSaved.setState({ auto: true })
  useOnline.setState({ online: false })
  await listen(3)
  useOnline.setState({ online: true })
  size = String(400 * 1024 * 1024)
  await listen(4)
  expect(files.size).toBe(0)
  expect(useSaved.getState().items).toEqual({})
  stop()
})

it('lets go of the oldest automatic copies but never of the pinned ones', async () => {
  await useSaved.getState().save(track(0))
  const stop = watchAutoSave()
  for (let n = 1; n <= 12; n++) await listen(n)
  const kept = Object.keys(useSaved.getState().items)
  expect(kept).toHaveLength(11)
  expect(kept).toContain(track(0).url)
  expect(files.has(track(1).url)).toBe(false)
  expect(files.has(track(12).url)).toBe(true)
  stop()
})

it('keeps a pinned copy pinned when it is played again', async () => {
  await useSaved.getState().save(track(1))
  const stop = watchAutoSave()
  await listen(1)
  expect(useSaved.getState().items[track(1).url].pinned).toBe(true)
  stop()
})
