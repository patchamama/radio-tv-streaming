import { hlsAudio, tsAudio } from './hls'

const packet = (pid: number, starts: boolean, payload: number[]) => {
  const out = new Uint8Array(188).fill(0xff)
  const pad = 184 - payload.length
  out.set([0x47, (starts ? 0x40 : 0) | (pid >> 8), pid & 0xff, pad ? 0x30 : 0x10])
  if (pad) {
    out[4] = pad - 1
    if (pad > 1) out[5] = 0
  }
  out.set(payload, 188 - payload.length)
  return [...out]
}
const section = (table: number, body: number[]) => [0, table, 0xb0, body.length + 9, 0, 1, 0xc1, 0, 0, ...body, 0, 0, 0, 0]
const pat = packet(0, true, section(0, [0, 1, 0xf0, 0x00]))
const pmt = packet(0x1000, true, section(2, [0xe1, 0x00, 0xf0, 0x00, 0x1b, 0xe1, 0x00, 0xf0, 0x00, 0x0f, 0xe1, 0x01, 0xf0, 0x00]))
const pes = (data: number[]) => [0, 0, 1, 0xc0, 0, 0, 0x80, 0x80, 5, 0x21, 0, 1, 0, 1, ...data]
const segment = (marks: number[]) =>
  new Uint8Array([...pat, ...pmt, ...packet(0x100, true, pes([9, 9, 9])), ...packet(0x101, true, pes(marks)), ...packet(0x101, false, [7, 7])])

it('takes the audio out of a television segment', () => {
  expect([...tsAudio(segment([1, 2, 3]))]).toEqual([1, 2, 3, 7, 7])
})

it('reads the audio rendition of a channel and every segment of a finished list', async () => {
  const files: Record<string, BodyInit> = {
    'https://tv.test/master.m3u8': '#EXTM3U\n#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",DEFAULT=YES,URI="audio/list.m3u8"\n#EXT-X-STREAM-INF:BANDWIDTH=900,AUDIO="a"\nvideo.m3u8\n',
    'https://tv.test/audio/list.m3u8': '#EXTM3U\n#EXT-X-TARGETDURATION:6\n#EXT-X-MEDIA-SEQUENCE:5\n#EXTINF:6,\none.ts\n#EXTINF:6,\ntwo.ts\n#EXT-X-ENDLIST\n',
    'https://tv.test/audio/one.ts': segment([1]),
    'https://tv.test/audio/two.ts': segment([2]),
  }
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(files[url])))
  const parts: number[] = []
  for await (const part of hlsAudio('https://tv.test/master.m3u8', new AbortController().signal)) parts.push(...part)
  expect(parts).toEqual([1, 7, 7, 2, 7, 7])
  vi.unstubAllGlobals()
})

it('refuses a locked channel', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="k"\n#EXTINF:6,\na.ts\n')))
  await expect(hlsAudio('https://tv.test/list.m3u8', new AbortController().signal).next()).rejects.toThrow('locked')
  vi.unstubAllGlobals()
})
