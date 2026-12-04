import type { Track } from '../types'

export interface MediaControls {
  play: () => void
  pause: () => void
  stop: () => void
  seekBy: (seconds: number) => void
  seekTo: (seconds: number) => void
  /** Moves to what follows or came before, when there is such a thing. */
  next?: () => void
  previous?: () => void
}

const BACK = 15
const FORWARD = 30

const supported = () => typeof navigator !== 'undefined' && 'mediaSession' in navigator

/** Lock screen, notification and headset buttons. Returns the function that releases them. */
export function bindMediaSession(track: Track, controls: MediaControls): () => void {
  if (!supported()) return () => {}
  const session = navigator.mediaSession
  const base = import.meta.env.BASE_URL
  if (typeof MediaMetadata !== 'undefined') {
    session.metadata = new MediaMetadata({
      title: track.title,
      artist: track.subtitle ?? 'Radio TV Streaming',
      album: 'Radio TV Streaming',
      artwork: track.logo
        ? [{ src: track.logo }]
        : [192, 512].map((n) => ({ src: `${base}icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
    })
  }
  const seekable = !track.live
  // Phones show either jump buttons or "next" on a locked screen: with something to move to, "next" wins.
  const moves = !!(controls.next || controls.previous)
  const jumps = seekable && !moves
  // Headsets send "track" buttons on double and triple press: without neighbours they jump.
  const handlers: Partial<Record<MediaSessionAction, MediaSessionActionHandler | null>> = {
    play: () => controls.play(),
    pause: () => controls.pause(),
    stop: () => controls.stop(),
    seekbackward: jumps ? (d) => controls.seekBy(-(d.seekOffset || BACK)) : null,
    seekforward: jumps ? (d) => controls.seekBy(d.seekOffset || FORWARD) : null,
    previoustrack: controls.previous ?? (seekable ? () => controls.seekBy(-BACK) : null),
    nexttrack: controls.next ?? (jumps ? () => controls.seekBy(FORWARD) : null),
    seekto: seekable ? (d) => d.seekTime !== undefined && controls.seekTo(d.seekTime) : null,
  }
  const set = (action: string, handler: MediaSessionActionHandler | null) => {
    try {
      session.setActionHandler(action as MediaSessionAction, handler)
    } catch {
      // The browser does not know this action.
    }
  }
  for (const [action, handler] of Object.entries(handlers)) set(action, handler)
  return () => {
    for (const action of Object.keys(handlers)) set(action, null)
    session.metadata = null
  }
}

export function updatePosition(position: number, duration: number, playbackRate: number) {
  if (!supported() || !Number.isFinite(duration) || duration <= 0) return
  navigator.mediaSession.setPositionState?.({ position: Math.min(Math.max(0, position), duration), duration, playbackRate })
}

export function setPlaying(playing: boolean) {
  if (supported()) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'
}
