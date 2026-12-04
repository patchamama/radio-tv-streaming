// @vitest-environment node
import { parseFrames, segments } from './frames'

// MPEG-1 Layer III, 128 kbps, 44.1 kHz: 417 bytes, 1152 samples
const mp3 = () => Object.assign(new Uint8Array(417), { 0: 0xff, 1: 0xfb, 2: 0x90, 3: 0x00 })
// AAC ADTS, 44.1 kHz, 200 bytes, 1024 samples
const aac = () => Object.assign(new Uint8Array(200), { 0: 0xff, 1: 0xf1, 2: 0x50, 3: 0x80, 4: 0x19, 5: 0x00, 6: 0x00 })
const join = (...parts: Uint8Array[]) => new Uint8Array(parts.flatMap((p) => [...p]))

describe('parseFrames', () => {
  it('splits MP3 frames after an ID3 tag and keeps the incomplete tail', () => {
    const id3 = join(new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 20]), new Uint8Array(20))
    const { frames, consumed } = parseFrames(join(id3, mp3(), mp3(), mp3().slice(0, 100)))
    expect(frames).toHaveLength(2)
    expect(frames[0].duration).toBeCloseTo(1152 / 44100)
    expect(consumed).toBe(30 + 834)
  })
  it('skips leading garbage when joining a live stream midway', () => {
    expect(parseFrames(join(new Uint8Array([1, 2, 0xff, 3]), mp3(), mp3())).frames).toHaveLength(2)
  })
  it('understands AAC ADTS', () => {
    const { frames } = parseFrames(join(aac(), aac()))
    expect(frames).toHaveLength(2)
    expect(frames[0].duration).toBeCloseTo(1024 / 44100)
  })
})

describe('segments', () => {
  async function* bytes(count: number) {
    for (let i = 0; i < count; i++) yield mp3()
  }
  const collect = async (count: number, from: number) => {
    const out = []
    for await (const s of segments(bytes(count), 1, from)) out.push(s)
    return out
  }
  it('groups frames into timed segments', async () => {
    const out = await collect(100, 0)
    expect(out).toHaveLength(3)
    expect(out[1].start).toBeCloseTo(out[0].end)
    expect(out[2].end).toBeCloseTo(100 * (1152 / 44100))
  })
  it('skips audio before the requested position', async () => {
    expect((await collect(100, 1.5))[0].start).toBeCloseTo(1.5, 1)
  })
  it('rejects data without audio frames', async () => {
    await expect((async () => {
      async function* junk() {
        yield new Uint8Array(300_000)
      }
      for await (const s of segments(junk(), 1, 0)) void s
    })()).rejects.toThrow('Unsupported')
  })
})

it('reads past a large cover picture in front of the sound', async () => {
  const cover = 600_000
  const tag = new Uint8Array(10 + cover)
  tag.set([0x49, 0x44, 0x33, 3, 0, 0, (cover >> 21) & 0x7f, (cover >> 14) & 0x7f, (cover >> 7) & 0x7f, cover & 0x7f])
  const sound = new Uint8Array(417 * 50)
  for (let i = 0; i < 50; i++) sound.set([0xff, 0xfb, 0x90, 0x00], i * 417)
  const file = new Uint8Array(tag.length + sound.length)
  file.set(tag)
  file.set(sound, tag.length)
  async function* arriving() {
    for (let at = 0; at < file.length; at += 65_536) yield file.subarray(at, at + 65_536)
  }
  let bytes = 0
  for await (const part of segments(arriving(), 29, 0)) bytes += part.bytes.length
  expect(bytes).toBe(sound.length)
})
