// @vitest-environment node
import { streamChunks } from './sources'

it('fails, so another input can be tried, when the address holds no readable audio (HLS playlist)', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('#EXTM3U\n#EXT-X-VERSION:3\nsegment1.ts\n')))
  await expect(streamChunks('https://x.test/live.m3u8', 0, new AbortController().signal).next()).rejects.toThrow('No readable audio')
})
