// @vitest-environment node
import { download, isDownloaded, offlineUrl, removeDownload } from './downloads'

beforeEach(() => {
  const store = new Map<string, Response>()
  vi.stubGlobal('caches', {
    open: async () => ({
      put: async (k: string, v: Response) => void store.set(k, v),
      match: async (k: string) => store.get(k)?.clone(),
      delete: async (k: string) => store.delete(k),
    }),
  })
})

it('stores an episode and serves it as a local URL', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('audio')))
  await download('https://x.test/e.mp3')
  expect(await isDownloaded('https://x.test/e.mp3')).toBe(true)
  expect(await offlineUrl('https://x.test/e.mp3')).toMatch(/^blob:/)
  await removeDownload('https://x.test/e.mp3')
  expect(await offlineUrl('https://x.test/e.mp3')).toBeNull()
})
it('fails loudly when the server refuses', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 403 })))
  await expect(download('https://x.test/e.mp3')).rejects.toThrow('403')
})
