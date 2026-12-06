import { fetchStreamTitle, titleOf } from './stream-title'

const EVERY = 8

/** A body as an Icecast server sends it: sound, a length in sixteens, the block, more sound. */
function body(block: string, encoding: 'utf8' | 'latin1' = 'utf8') {
  const text = Buffer.from(block, encoding)
  const size = Math.ceil(text.length / 16)
  const padded = Buffer.concat([text, Buffer.alloc(size * 16 - text.length)])
  return Buffer.concat([Buffer.alloc(EVERY, 1), Buffer.from([size]), padded, Buffer.alloc(EVERY, 2)])
}

const stream = (bytes: Buffer, headers: Record<string, string> = { 'icy-metaint': String(EVERY) }) => new Response(new Uint8Array(bytes), { headers })

let calls: { url: string; icy: boolean }[] = []
const answer = (handler: (url: string) => Response | Promise<Response>) =>
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    calls.push({ url, icy: !!(init.headers as Record<string, string> | undefined)?.['Icy-MetaData'] })
    return handler(url)
  })

beforeEach(() => {
  calls = []
})
afterEach(() => vi.unstubAllGlobals())

it('reads the title that a station sends inside its stream', async () => {
  answer(() => stream(body("StreamTitle='Roda - GILBERTO GIL';")))
  expect(await fetchStreamTitle('https://x.test/live.mp3')).toBe('Roda - GILBERTO GIL')
  expect(calls).toEqual([{ url: 'https://x.test/live.mp3', icy: true }])
})

it('reads German letters sent as UTF-8 and as Latin-1', async () => {
  answer(() => stream(body("StreamTitle='Gespräch über Bücher';")))
  expect(await fetchStreamTitle('https://x.test/a.mp3')).toBe('Gespräch über Bücher')
  answer(() => stream(body("StreamTitle='Gespräch über Bücher';", 'latin1')))
  expect(await fetchStreamTitle('https://x.test/a.mp3')).toBe('Gespräch über Bücher')
})

it('says nothing for an empty title, and asks the playlist of the server when the stream is not readable', async () => {
  answer((url) => (url.endsWith('.xspf') ? new Response('<playlist><trackList><track><title>Popo - SHORTY ROGERS &amp; HIS GIANTS</title></track></trackList></playlist>') : stream(Buffer.alloc(40), {})))
  expect(await fetchStreamTitle('https://x.test/jazz.mp3')).toBe('Popo - SHORTY ROGERS & HIS GIANTS')
  answer((url) => (url.endsWith('.xspf') ? new Response('', { status: 404 }) : stream(body("StreamTitle='';"))))
  expect(await fetchStreamTitle('https://x.test/jazz.mp3')).toBeNull()
})

it('gives up quietly when the browser may not ask, and leaves HLS and other addresses alone', async () => {
  answer(() => {
    throw new TypeError('Failed to fetch')
  })
  expect(await fetchStreamTitle('https://x.test/live.mp3')).toBeNull()
  calls = []
  expect(await fetchStreamTitle('https://x.test/tv/master.m3u8')).toBeNull()
  expect(await fetchStreamTitle('blob:abc')).toBeNull()
  expect(calls).toEqual([])
})

it('takes the text of the block, quotes inside it included', () => {
  expect(titleOf("StreamTitle='It's a title';StreamUrl='';")).toBe("It's a title")
  expect(titleOf("StreamTitle='  ';")).toBeNull()
  expect(titleOf('nothing here')).toBeNull()
})
