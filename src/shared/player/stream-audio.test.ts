import { createAudioFeed } from './stream-audio'

const bytes = (...v: number[]) => new Uint8Array(v)
const heard: number[][] = []
const decode = async (data: ArrayBuffer) => {
  heard.push([...new Uint8Array(data)])
  return new Float32Array([0.5])
}
const take = async (chunks: AsyncGenerator<{ start: number; end: number }>) => {
  const { value } = await chunks.next()
  return value && [value.start, value.end]
}

beforeEach(() => void (heard.length = 0))

it('gives the sound the player has loaded in pieces long enough to be written down, from where it is', async () => {
  const feed = createAudioFeed(decode)
  feed.init(bytes(9))
  for (let n = 0; n < 5; n++) feed.append(n, n * 4, 4, bytes(n))
  const chunks = feed.chunks(5, new AbortController().signal)
  expect(await take(chunks)).toEqual([4, 16])
  expect(heard[0]).toEqual([9, 1, 2, 3])
})

it('waits for what is still to come, also of a segment that arrives in parts, until stopped', async () => {
  const feed = createAudioFeed(decode)
  const over = new AbortController()
  feed.init(bytes(9))
  feed.append(1, 0, 4, bytes(1))
  const chunks = feed.chunks(0, over.signal)
  const next = take(chunks)
  feed.append(2, 4, 4, bytes(2))
  feed.append(2, 4, 4, bytes(3))
  feed.append(3, 8, 4, bytes(4))
  expect(await next).toEqual([0, 12])
  expect(heard[0]).toEqual([9, 1, 2, 3, 4])
  const last = take(chunks)
  over.abort()
  expect(await last).toBeUndefined()
})

it('does not join sound from both sides of a gap, and forgets what is long past', async () => {
  const feed = createAudioFeed(decode)
  feed.init(bytes(9))
  feed.append(1, 0, 4, bytes(1))
  feed.append(7, 400, 4, bytes(7))
  feed.append(8, 404, 4, bytes(8))
  feed.append(9, 408, 4, bytes(9))
  expect(await take(feed.chunks(0, new AbortController().signal))).toEqual([400, 412])
})
