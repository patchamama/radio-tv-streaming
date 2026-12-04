import { useEffect, useRef, useState, type RefObject } from 'react'

const ORIGIN = 'https://www.youtube-nocookie.com'

export interface Subtitles {
  languageCode: string
  displayName?: string
}

export interface VideoState {
  /** The player has answered, so it can be steered with messages. */
  heard: boolean
  time: number
  duration: number
  playing: boolean
  tracks: Subtitles[]
  /** Language of the subtitles the player reports as shown. */
  track: string
}

interface Info {
  currentTime?: number
  duration?: number
  playerState?: number
  captions?: { tracklist?: Subtitles[]; track?: { languageCode?: string } }
}

const reduce = (state: VideoState, info: Info): VideoState => ({
  heard: true,
  time: info.currentTime ?? state.time,
  duration: info.duration || state.duration,
  playing: info.playerState === undefined ? state.playing : info.playerState === 1 || info.playerState === 3,
  tracks: info.captions?.tracklist?.length ? info.captions.tracklist.filter((s) => typeof s?.languageCode === 'string') : state.tracks,
  track: info.captions?.track ? (info.captions.track.languageCode ?? '') : state.track,
})

/** Follows and steers an embedded player through its messages, without loading any script of YouTube. */
export function useYouTube(frame: RefObject<HTMLIFrameElement | null>) {
  const [state, setState] = useState<VideoState>({ heard: false, time: 0, duration: 0, playing: false, tracks: [], track: '' })
  const heard = useRef(false)

  const send = (message: object) => frame.current?.contentWindow?.postMessage(JSON.stringify({ ...message, id: 1, channel: 'widget' }), ORIGIN)
  const command = (func: string, ...args: unknown[]) => send({ event: 'command', func, args })

  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (e.origin !== ORIGIN || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return
      try {
        const message = JSON.parse(e.data) as { info?: unknown }
        if (!message.info || typeof message.info !== 'object') return
        heard.current = true
        setState((s) => reduce(s, message.info as Info))
      } catch {
        // Not a message of the player.
      }
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [frame])

  const timer = useRef<ReturnType<typeof setInterval>>(undefined)
  useEffect(() => () => clearInterval(timer.current), [])

  /** The player only reports after being asked, and may not be ready to hear the first time. */
  const listen = () => {
    clearInterval(timer.current)
    let tries = 0
    const ask = () => {
      send({ event: 'listening' })
      if (heard.current || ++tries > 20) clearInterval(timer.current)
    }
    timer.current = setInterval(ask, 500)
    ask()
  }

  return { state, command, listen, ready: () => heard.current }
}
