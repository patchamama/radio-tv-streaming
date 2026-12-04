import { isNight } from '../alarm/night'
import { isLocalMusic, MUSIC_CACHE } from '../music/local'
import { segments, type Segment } from '../speech/frames'
import { isSpotifyUri } from '../spotify-play'
import type { Track } from '../types'
import { isRecording } from './files'
import { hlsAudio, isPlaylist } from './hls'

/** About the window the speech model works on, so that no work is wasted. */
const SECONDS = 28
/** Largest file of a container that cannot be split, such as M4A or MP4. */
const WHOLE = 60 * 1024 * 1024
const RETRIES = 5

/** Only sound with an address of its own can be copied: no web pages, embedded players or Spotify. */
export const canRecord = (track: Track) =>
  !track.page && !isSpotifyUri(track.url) && !isRecording(track.url) && !isNight(track.url) && /^https?:\/\//i.test(track.url)

export interface Part extends Segment {
  type: string
}

const typeOf = (b: Uint8Array) => ((b[1] & 0xf6) === 0xf0 ? 'audio/aac' : 'audio/mpeg')

async function* read(res: Response) {
  const reader = res.body!.getReader()
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return
      yield value
    }
  } finally {
    void reader.cancel().catch(() => {})
  }
}

async function open(url: string, signal: AbortSignal) {
  const kept = isLocalMusic(url) ? await (await caches.open(MUSIC_CACHE)).match(url) : await globalThis.caches?.match(url)
  const res = kept ?? (await fetch(url, { signal }))
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
  return res
}

async function* framed(source: AsyncIterable<Uint8Array>): AsyncGenerator<Part> {
  for await (const s of segments(source, SECONDS, 0)) yield { ...s, type: typeOf(s.bytes) }
}

async function* connect(track: Track, signal: AbortSignal): AsyncGenerator<Part> {
  if (isPlaylist(track.url)) return yield* framed(hlsAudio(track.url, signal))
  const res = await open(track.url, signal)
  const type = res.headers.get('content-type')?.split(';')[0] ?? ''
  if (track.live || !/mp4|m4a|webm|ogg/i.test(`${type} ${track.url.split('?')[0].split('.').pop()}`)) return yield* framed(read(res))
  if (Number(res.headers.get('content-length')) > WHOLE) throw new Error('Too large to keep')
  const bytes = new Uint8Array(await res.arrayBuffer())
  if (bytes.length > WHOLE) throw new Error('Too large to keep')
  // Its length is only known once decoded.
  yield { bytes, start: 0, end: 0, type: type || 'audio/mp4' }
}

/** The sound of a track in parts, on a connection of its own; a broadcast that drops is joined again. */
export async function* capture(track: Track, signal: AbortSignal): AsyncGenerator<Part> {
  let before = 0
  let failures = 0
  for (;;) {
    let end = 0
    try {
      for await (const part of connect(track, signal)) {
        failures = 0
        end = part.end
        yield { ...part, start: before + part.start, end: before + part.end }
      }
      if (!track.live || isPlaylist(track.url)) return
    } catch (error) {
      if (signal.aborted) return
      // What never started, and files, are reported at once.
      if (!track.live || before + end === 0 || ++failures > RETRIES) throw error
      await new Promise((r) => setTimeout(r, 2000))
    }
    if (signal.aborted) return
    before += end
  }
}
