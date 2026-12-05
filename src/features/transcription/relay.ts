import { followPlayer } from './follow'

/** Seconds of room before the first piece, and added each time its text still arrives too late. */
export const CUSHION = 3
const MOST = 30
/** How long before its moment a piece is handed to the audio output. */
const AHEAD = 0.5
const TICK = 200

interface Piece {
  start: number
  end: number
  buffer?: AudioBuffer
  broken?: boolean
  written: boolean
}

export interface Relay {
  /** A piece of the broadcast, as received. */
  push: (chunk: { start: number; end: number; bytes?: ArrayBuffer }) => void
  /** The text is there up to this second of the broadcast: the sound up to it may be heard. */
  release: (upTo: number) => void
  /** Seconds the sound comes later than needed, chosen by hand. */
  extra: (seconds: number) => void
  /** The second of the broadcast being heard; -1 before the first. */
  heard: () => number
  quiet: (quiet: boolean) => void
}

/**
 * Plays a broadcast from the pieces read for its transcript, each one only once its text is there,
 * while the player itself stays silent. It works where the sound of the player cannot be copied.
 * `changed` is told how many seconds late it sounds, and null when it gives the player back.
 */
export function createRelay(context: AudioContext, element: HTMLMediaElement, signal: AbortSignal, extra: number, changed: (late: number | null) => void): Relay {
  const created = context.currentTime
  const pieces: Piece[] = []
  const playing: { at: number; start: number; end: number; source: AudioBufferSourceNode }[] = []
  const volume = context.createGain()
  volume.connect(context.destination)
  let cushion = CUSHION
  let added = extra
  /** When the next piece sounds, and where the one before it ends. */
  let next: number | null = null
  let free = 0
  let loudness = 1
  let quieted = false
  const apply = () => {
    volume.gain.value = quieted ? 0 : loudness
  }
  element.muted = true
  followPlayer(context, element, signal, false, (value) => {
    loudness = value
    apply()
  })

  const tick = () => {
    while (pieces[0]?.broken) pieces.shift()
    const head = pieces[0]
    if (!head?.written || !head.buffer) return
    const now = context.currentTime
    if (next === null) next = now + cushion + added
    else if (now > next) {
      cushion = Math.min(MOST, cushion + CUSHION)
      next = now + cushion + added
    }
    if (next - now > AHEAD) return
    const source = context.createBufferSource()
    source.buffer = head.buffer
    source.connect(volume)
    source.start(next)
    playing.push({ at: next, start: head.start, end: head.end, source })
    if (playing.length > 20) playing.shift()
    changed(Math.round(next - created - head.start))
    next = free = next + head.buffer.duration
    pieces.shift()
  }
  const timer = setInterval(tick, TICK)

  signal.addEventListener('abort', () => {
    clearInterval(timer)
    for (const { source } of playing) source.stop()
    volume.disconnect()
    element.muted = false
    // Whoever made the context may have closed it already.
    void context.close().catch(() => {})
    changed(null)
  }, { once: true })

  return {
    push({ start, end, bytes }) {
      if (!bytes) return
      const piece: Piece = { start, end, written: false }
      pieces.push(piece)
      context.decodeAudioData(bytes).then((buffer) => (piece.buffer = buffer), () => (piece.broken = true))
    },
    release(upTo) {
      for (const piece of pieces) if (piece.end <= upTo + 0.01) piece.written = true
      tick()
    },
    extra(seconds) {
      // Less delay only takes back silence: nothing that is sounding is cut.
      if (next !== null) next = Math.max(free, next + seconds - added)
      added = seconds
    },
    heard() {
      const last = playing.findLast((p) => p.at <= context.currentTime)
      return last ? Math.min(last.end, last.start + context.currentTime - last.at) : -1
    },
    quiet(quiet) {
      quieted = quiet
      apply()
    },
  }
}
