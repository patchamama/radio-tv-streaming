import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../format'
import { useT } from '../i18n/prefs'
import { startSpotify, type SpotifyController, type SpotifyFailure } from '../spotify-play'
import type { Track } from '../types'
import { playerToggle } from './element'
import { bindMediaSession, setPlaying } from './media-session'
import { usePlayer } from './store'

/** Spotify audio is protected: it plays through Spotify's own web player, so it cannot be downloaded or transcribed. */
export function SpotifyPlayer({ track }: { track: Track }) {
  const t = useT()
  const { autoplay, play, stop, seekTo, setTime, savePosition } = usePlayer()
  const controller = useRef<SpotifyController | null>(null)
  const [state, setState] = useState({ position: 0, duration: 0, paused: true })
  const [failure, setFailure] = useState<SpotifyFailure | null>(null)

  useEffect(() => {
    if (!autoplay) return
    let closed = false
    let timer: ReturnType<typeof setInterval> | undefined
    const from = usePlayer.getState().seekTo ?? usePlayer.getState().positions[track.id] ?? 0
    startSpotify(track.account ?? '', track.url, from, { error: (kind) => !closed && setFailure(kind) }).then(
      (c) => {
        if (closed) return c.close()
        controller.current = c
        timer = setInterval(() => {
          void c.state().then((s) => {
            if (!s || closed) return
            setState(s)
            setPlaying(!s.paused)
            usePlayer.setState({ sounding: !s.paused })
            const now = Math.floor(s.position)
            setTime(now)
            if (now > 0 && now % 5 === 0) savePosition(track, now)
          })
        }, 1000)
      },
      (error: Error) => !closed && setFailure(error.message === 'auth' ? 'auth' : 'unsupported'),
    )
    return () => {
      closed = true
      clearInterval(timer)
      controller.current?.close()
      controller.current = null
    }
  }, [track, autoplay, setTime, savePosition])

  useEffect(() => {
    if (seekTo !== null) controller.current?.seek(seekTo)
  }, [seekTo])

  useEffect(
    () =>
      bindMediaSession(track, {
        play: () => controller.current?.resume(),
        pause: () => controller.current?.pause(),
        stop,
        seekBy: (seconds) => controller.current?.seek(Math.max(0, usePlayer.getState().time + seconds)),
        seekTo: (seconds) => controller.current?.seek(seconds),
      }),
    [track, stop],
  )

  const toggle = () => {
    setFailure(null)
    if (autoplay) controller.current?.toggle()
    else play(track)
  }
  useEffect(() => {
    playerToggle.current = toggle
    return () => {
      playerToggle.current = null
    }
  })

  return (
    <div className="flex w-full max-w-md flex-wrap items-center gap-2">
      <button type="button" className="btn" onClick={toggle}>
        {autoplay && !state.paused ? t('pause') : t('play')}
      </button>
      <input type="range" className="min-w-0 flex-1" aria-label={t('position')} min={0} max={Math.max(1, Math.floor(state.duration))} value={Math.floor(state.position)}
        onChange={(e) => controller.current?.seek(Number(e.target.value))} />
      <span className="text-sm tabular-nums">{formatTime(state.position)}</span>
      {failure && <p role="alert" className="w-full text-sm text-red-600">{t(`spotify.${failure}`)}</p>}
      <a className="link text-sm" href={track.link} target="_blank" rel="noreferrer">Spotify</a>
    </div>
  )
}
