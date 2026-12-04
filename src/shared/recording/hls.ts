const PACKET = 188

/** The AAC or MP3 stream inside an MPEG transport segment; other data is returned as it came. */
export function tsAudio(data: Uint8Array): Uint8Array {
  if (data[0] !== 0x47 || data[PACKET] !== 0x47) return data
  let table = -1
  let audio = -1
  const parts: Uint8Array[] = []
  for (let at = 0; at + PACKET <= data.length; at += PACKET) {
    const pid = ((data[at + 1] & 0x1f) << 8) | data[at + 2]
    const starts = !!(data[at + 1] & 0x40)
    const adaptation = data[at + 3] & 0x20 ? 1 + data[at + 4] : 0
    if (!(data[at + 3] & 0x10) || 4 + adaptation >= PACKET) continue
    let payload = data.subarray(at + 4 + adaptation, at + PACKET)
    if ((pid === 0 || pid === table) && starts) {
      const s = payload.subarray(1 + payload[0])
      const end = 3 + (((s[1] & 0x0f) << 8) | s[2]) - 4
      if (pid === 0) {
        for (let i = 8; i + 4 <= end; i += 4) if ((s[i] << 8) | s[i + 1]) table = ((s[i + 2] & 0x1f) << 8) | s[i + 3]
      } else {
        for (let i = 12 + (((s[10] & 0x0f) << 8) | s[11]); i + 5 <= end && audio < 0; i += 5 + (((s[i + 3] & 0x0f) << 8) | s[i + 4])) {
          // MPEG audio (3, 4) or AAC with ADTS headers (15).
          if ([0x03, 0x04, 0x0f].includes(s[i])) audio = ((s[i + 1] & 0x1f) << 8) | s[i + 2]
        }
      }
      continue
    }
    if (pid !== audio) continue
    if (starts && payload[0] === 0 && payload[1] === 0 && payload[2] === 1) payload = payload.subarray(9 + payload[8])
    parts.push(payload)
  }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

export const isPlaylist = (url: string) => url.split('?')[0].endsWith('.m3u8')

const attribute = (line: string, name: string) => new RegExp(`${name}=("[^"]*"|[^,]*)`).exec(line)?.[1].replace(/"/g, '')

/** The list that carries the sound: the audio rendition of a channel, or else its lightest variant. */
function soundList(text: string, base: string): string | null {
  const lines = text.split('\n').map((l) => l.trim())
  if (!lines.some((l) => l.startsWith('#EXT-X-STREAM-INF'))) return null
  const renditions = lines.filter((l) => l.startsWith('#EXT-X-MEDIA:') && l.includes('TYPE=AUDIO') && attribute(l, 'URI'))
  const rendition = renditions.find((l) => l.includes('DEFAULT=YES')) ?? renditions[0]
  if (rendition) return new URL(attribute(rendition, 'URI')!, base).href
  const variants = lines.flatMap((l, i) => (l.startsWith('#EXT-X-STREAM-INF') ? [{ weight: Number(attribute(l, 'BANDWIDTH')) || 0, uri: lines[i + 1] }] : []))
  return new URL(variants.sort((a, b) => a.weight - b.weight)[0].uri, base).href
}

function segmentList(text: string, base: string) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  if (lines.some((l) => l.startsWith('#EXT-X-KEY') && attribute(l, 'METHOD') !== 'NONE')) throw new Error('This channel is locked')
  const number = (tag: string, other: number) => Number(lines.find((l) => l.startsWith(tag))?.slice(tag.length + 1)) || other
  return {
    first: number('#EXT-X-MEDIA-SEQUENCE', 0),
    every: number('#EXT-X-TARGETDURATION', 6),
    ended: lines.includes('#EXT-X-ENDLIST'),
    segments: lines.filter((l) => !l.startsWith('#')).map((l) => new URL(l, base).href),
  }
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => (clearTimeout(timer), resolve()), { once: true })
  })

async function get(url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal, cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res
}

/** The sound of an HLS address, segment by segment: all of a finished list, or what a live one adds. */
export async function* hlsAudio(url: string, signal: AbortSignal): AsyncGenerator<Uint8Array> {
  let list = url
  let text = await (await get(list, signal)).text()
  const inner = soundList(text, list)
  if (inner) {
    list = inner
    text = await (await get(list, signal)).text()
  }
  let next = -1
  while (!signal.aborted) {
    const { first, every, ended, segments } = segmentList(text, list)
    // A broadcast is joined near what is being heard now.
    if (next < first) next = next < 0 && !ended ? first + Math.max(0, segments.length - 2) : first
    for (; next < first + segments.length && !signal.aborted; next++) {
      yield tsAudio(new Uint8Array(await (await get(segments[next - first], signal)).arrayBuffer()))
    }
    if (ended || signal.aborted) return
    await wait((every * 1000) / 2, signal)
    if (!signal.aborted) text = await (await get(list, signal)).text()
  }
}
