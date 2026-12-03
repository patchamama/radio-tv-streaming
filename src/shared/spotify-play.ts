import { formatTime } from './format'
import { safeUrl } from './feeds/parse'
import type { Result } from './result'
import { spotifyToken } from './spotify'

export type SpotifyFailure = 'premium' | 'auth' | 'unsupported' | 'tap' | 'playback'

export interface SpotifyController {
  toggle: () => void
  pause: () => void
  resume: () => void
  seek: (seconds: number) => void
  state: () => Promise<{ position: number; duration: number; paused: boolean } | null>
  close: () => void
}

interface SdkPlayer {
  connect: () => Promise<boolean>
  disconnect: () => void
  addListener: (event: string, callback: (data: { device_id: string }) => void) => void
  togglePlay: () => Promise<void>
  pause: () => Promise<void>
  resume: () => Promise<void>
  seek: (ms: number) => Promise<void>
  activateElement?: () => Promise<void>
  getCurrentState: () => Promise<{ position: number; duration: number; paused: boolean } | null>
}

interface Sdk {
  Player: new (options: { name: string; getOAuthToken: (cb: (token: string) => void) => void }) => SdkPlayer
}

type SpotifyWindow = Window & { Spotify?: Sdk; onSpotifyWebPlaybackSDKReady?: () => void }

export const isSpotifyUri = (url: string) => /^spotify:episode:[A-Za-z0-9]+$/.test(url)

let loading: Promise<Sdk> | null = null

function loadSdk(): Promise<Sdk> {
  const w = window as SpotifyWindow
  if (w.Spotify) return Promise.resolve(w.Spotify)
  loading ??= new Promise<Sdk>((resolve, reject) => {
    w.onSpotifyWebPlaybackSDKReady = () => resolve(w.Spotify!)
    const script = document.createElement('script')
    script.src = 'https://sdk.scdn.co/spotify-player.js'
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('Spotify player could not be loaded'))
    }
    document.head.append(script)
  })
  return loading
}

/** Registers this browser as a Spotify device and plays one episode on it. Requires Premium. */
export async function startSpotify(accountId: string, uri: string, from: number, events: { error: (kind: SpotifyFailure) => void }): Promise<SpotifyController> {
  if (!spotifyToken(accountId)) throw new Error('auth')
  const sdk = await loadSdk()
  const player = new sdk.Player({ name: 'Radio TV Streaming', getOAuthToken: (cb) => cb(spotifyToken(accountId) ?? '') })
  player.addListener('ready', ({ device_id }) => {
    void fetch(`https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(device_id)}`, {
      method: 'PUT',
      headers: { authorization: `Bearer ${spotifyToken(accountId) ?? ''}`, 'content-type': 'application/json' },
      body: JSON.stringify({ uris: [uri], position_ms: Math.round(from * 1000) }),
    }).then(
      (res) => {
        if (!res.ok) events.error(res.status === 401 || res.status === 403 ? 'auth' : 'playback')
      },
      () => events.error('playback'),
    )
  })
  const failures: Record<string, SpotifyFailure> = {
    account_error: 'premium', authentication_error: 'auth', initialization_error: 'unsupported', autoplay_failed: 'tap', playback_error: 'playback',
  }
  for (const [event, kind] of Object.entries(failures)) player.addListener(event, () => events.error(kind))
  if (!(await player.connect())) events.error('unsupported')
  return {
    // Called from a click: phones only start audio after a gesture.
    toggle: () => void Promise.resolve(player.activateElement?.()).then(() => player.togglePlay()),
    pause: () => void player.pause(),
    resume: () => void player.resume(),
    seek: (seconds) => void player.seek(Math.round(seconds * 1000)),
    state: async () => {
      const s = await player.getCurrentState()
      return s && { position: s.position / 1000, duration: s.duration / 1000, paused: s.paused }
    },
    close: () => player.disconnect(),
  }
}

export interface SpotifyEpisode { id: string; name: string; description?: string; release_date?: string; duration_ms?: number }

export function episodeResult(e: SpotifyEpisode, accountId: string, show?: string): Result {
  const link = safeUrl(`https://open.spotify.com/episode/${encodeURIComponent(e.id)}`)
  const id = `spotify:${e.id}`
  return {
    id,
    title: e.name,
    subtitle: show,
    summary: e.description?.slice(0, 300),
    link,
    date: e.release_date ? new Date(e.release_date).toISOString() : undefined,
    duration: e.duration_ms ? formatTime(e.duration_ms / 1000) : undefined,
    embedUrl: `https://open.spotify.com/embed/episode/${encodeURIComponent(e.id)}`,
    track: { id, title: e.name, subtitle: show ?? 'Spotify', url: `spotify:episode:${e.id}`, live: false, link, account: accountId },
  }
}

export async function spotifyEpisodes(showId: string, accountId: string, market: string, show?: string): Promise<Result[]> {
  const token = spotifyToken(accountId)
  if (!token) throw new Error('Spotify sign-in required')
  const res = await fetch(`https://api.spotify.com/v1/shows/${encodeURIComponent(showId)}/episodes?${new URLSearchParams({ limit: '50', market })}`, {
    headers: { authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const { items } = (await res.json()) as { items: (SpotifyEpisode | null)[] }
  return items.filter((e) => e !== null).map((e) => episodeResult(e, accountId, show))
}
