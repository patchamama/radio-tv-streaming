export interface Frame {
  offset: number
  length: number
  duration: number
}

const MP3_RATES = [44100, 48000, 32000]
const AAC_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350]
const V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
const V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0]

function header(b: Uint8Array, i: number): Omit<Frame, 'offset'> | null {
  if (b[i] !== 0xff) return null
  if ((b[i + 1] & 0xf6) === 0xf0) {
    const rate = AAC_RATES[(b[i + 2] >> 2) & 0x0f]
    const length = ((b[i + 3] & 0x03) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5)
    return rate && length > 7 ? { length, duration: 1024 / rate } : null
  }
  if ((b[i + 1] & 0xe6) !== 0xe2) return null // MPEG audio, Layer III
  const version = (b[i + 1] >> 3) & 0x03
  if (version === 1) return null
  const bitrate = (version === 3 ? V1_L3 : V2_L3)[b[i + 2] >> 4]
  const base = MP3_RATES[(b[i + 2] >> 2) & 0x03]
  if (!bitrate || !base) return null
  const rate = base / (version === 3 ? 1 : version === 2 ? 2 : 4)
  const samples = version === 3 ? 1152 : 576
  const length = Math.floor(((samples / 8) * bitrate * 1000) / rate) + ((b[i + 2] >> 1) & 1)
  return { length, duration: samples / rate }
}

/** Returns the complete MP3 or AAC frames in the buffer and how many bytes can be discarded. */
export function parseFrames(b: Uint8Array): { frames: Frame[]; consumed: number } {
  const frames: Frame[] = []
  let i = 0
  while (i + 10 <= b.length) {
    if (b[i] === 0x49 && b[i + 1] === 0x44 && b[i + 2] === 0x33) {
      const size = 10 + ((b[i + 6] << 21) | (b[i + 7] << 14) | (b[i + 8] << 7) | b[i + 9])
      if (i + size > b.length) break
      i += size
      continue
    }
    const h = header(b, i)
    if (!h) {
      i++
      continue
    }
    const next = i + h.length
    if (next > b.length) break
    // Out of sync, a real frame must be followed by another one.
    const synced = frames.length > 0 && frames[frames.length - 1].offset + frames[frames.length - 1].length === i
    if (!synced && next + 6 <= b.length && !header(b, next) && b[next] !== 0x49 && b[next] !== 0x54) {
      i++
      continue
    }
    frames.push({ offset: i, ...h })
    i = next
  }
  return { frames, consumed: i }
}

const TAG_LIMIT = 20_000_000

export interface Segment {
  bytes: Uint8Array<ArrayBuffer>
  start: number
  end: number
}

const concat = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

/** Groups an audio byte stream into independently decodable segments of about `seconds`, starting at `from`. */
export async function* segments(source: AsyncIterable<Uint8Array>, seconds: number, from: number): AsyncGenerator<Segment> {
  let pending: Uint8Array = new Uint8Array(0)
  let parts: Uint8Array[] = []
  let time = 0
  let start = 0
  let found = false
  let scanned = 0
  for await (const chunk of source) {
    pending = concat([pending, chunk])
    const { frames, consumed } = parseFrames(pending)
    for (const f of frames) {
      found = true
      const end = time + f.duration
      if (end > from) {
        if (!parts.length) start = time
        parts.push(pending.slice(f.offset, f.offset + f.length))
        if (end - start >= seconds) {
          yield { bytes: concat(parts), start, end }
          parts = []
        }
      }
      time = end
    }
    scanned += chunk.length
    pending = pending.slice(consumed)
    // A tag still arriving, such as one with a large cover picture, is no sign of an unknown format.
    const tagged = pending[0] === 0x49 && pending[1] === 0x44 && pending[2] === 0x33 && scanned < TAG_LIMIT
    if (!found && !tagged && scanned > 256_000) throw new Error('Unsupported audio format')
  }
  if (parts.length) yield { bytes: concat(parts), start, end: time }
}
