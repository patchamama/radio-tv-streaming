import { useEffect, useRef, useState } from 'react'
import { isNight, quietAddress } from '../alarm/night'
import { Sizeable } from '../components/Sizeable'
import { useT } from '../i18n/prefs'
import { isLocalMusic } from '../music/local'
import { offlineUrl } from '../offline/downloads'
import { isRecording } from '../recording/files'
import { playOn } from '../recording/grow'
import type { Track } from '../types'
import { playerElement, playerToggle } from './element'
import { useKeepPlaying } from './keep-playing'
import { bindMediaSession, setPlaying, updatePosition } from './media-session'
import { useNeighbours } from './neighbours'
import { OfficialPage } from './OfficialPage'
import { usePlayer } from './store'
import { createAudioFeed, useStreamAudio } from './stream-audio'

const isHls = (url: string) => url.split('?')[0].endsWith('.m3u8')

/** The native player. Sound uses an audio element: phones pause video elements when the screen locks. */
export function MediaPlayer({ track }: { track: Track }) {
  const t = useT()
  const { rate, setTime, savePosition, stop, seekTo, autoplay } = usePlayer()
  const ref = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState<string | null>(null)
  // Sources are first requested with CORS so their audio can be transcribed; those that refuse are replayed without it.
  const [noCors, setNoCors] = useState<string | null>(null)
  // Raised to connect again to the same address.
  const [connection, setConnection] = useState(0)
  const { resuming, recovers } = useKeepPlaying(ref, track, () => setConnection((n) => n + 1))

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let destroy: (() => void) | undefined
    let cancelled = false
    const withCors = noCors !== track.url
    if (withCors) el.crossOrigin = 'anonymous'
    else el.removeAttribute('crossorigin')
    el.dataset.cors = withCors ? 'yes' : 'no'
    playerElement.current = el
    const start = () => {
      if (usePlayer.getState().autoplay) void el.play()?.catch(() => {})
    }
    const native = !!el.canPlayType('application/vnd.apple.mpegurl')
    // Only Apple's own player lets live television go back; elsewhere that takes hls.js, which needs CORS.
    const rewindable = !!track.video && !!track.live && withCors && !/Apple/.test(navigator.vendor) && 'MediaSource' in window
    if (isNight(track.url)) {
      // Started without waiting for anything, while the touch that asked for it still counts.
      el.removeAttribute('crossorigin')
      el.src = quietAddress()
      el.loop = true
      start()
      destroy = () => {
        el.loop = false
      }
    } else if (isHls(track.url) && (!native || rewindable)) {
      void import('hls.js').then(({ default: Hls }) => {
        if (cancelled) return
        if (native && !Hls.isSupported()) {
          el.src = track.url
          return start()
        }
        const hls = new Hls()
        // Television loads its sound ahead of what it shows: it is handed on, to be written down early.
        const feed = track.video && track.live ? createAudioFeed() : null
        if (feed) {
          hls.on(Hls.Events.BUFFER_CODECS, (_, tracks) => {
            const header = (tracks.audio ?? tracks.audiovideo)?.initSegment
            if (header) feed.init(header)
          })
          hls.on(Hls.Events.BUFFER_APPENDING, (_, { type, frag, data }) => {
            if (type !== 'video') feed.append(frag.sn, frag.start, frag.duration, data)
          })
          useStreamAudio.setState({ feed })
        }
        // Unlike the native player, this one reports a broken stream here and not on the element.
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (!data.fatal || recovers()) return
          if (native && withCors) setNoCors(track.url)
          else setFailed(track.url)
        })
        hls.loadSource(track.url)
        hls.attachMedia(el)
        destroy = () => {
          if (feed) useStreamAudio.setState({ feed: null })
          hls.destroy()
        }
        start()
      })
    } else if (track.live) {
      el.src = track.url
      start()
    } else {
      void offlineUrl(track.url).catch(() => null).then((local) => {
        if (cancelled) return
        el.src = local ?? track.url
        if (local) destroy = () => URL.revokeObjectURL(local)
        start()
      })
    }
    return () => {
      cancelled = true
      destroy?.()
    }
  }, [track, noCors, connection, recovers])

  const around = useNeighbours()
  const known = around.url === track.url
  const next = known ? around.next : undefined
  const previous = known ? around.previous : undefined

  useEffect(
    () =>
      bindMediaSession(track, {
        next: next && (() => usePlayer.getState().play(next)),
        previous: previous && (() => usePlayer.getState().play(previous)),
        play: () => void ref.current?.play()?.catch(() => {}),
        // Night mode must not end by a headset or a stray touch on the locked screen: only from the app.
        pause: () => {
          if (!isNight(track.url)) ref.current?.pause()
        },
        stop: () => {
          if (!isNight(track.url)) stop()
        },
        seekBy: (seconds) => {
          if (ref.current) ref.current.currentTime = Math.max(0, ref.current.currentTime + seconds)
        },
        seekTo: (seconds) => {
          if (ref.current) ref.current.currentTime = seconds
        },
      }),
    [track, stop, next, previous],
  )

  useEffect(() => {
    playerToggle.current = () => {
      const el = ref.current
      if (!el) return
      if (!el.paused) return el.pause()
      usePlayer.setState({ autoplay: true })
      void el.play()?.catch(() => {})
    }
    return () => {
      playerToggle.current = null
    }
  }, [])

  // Pressing play on a restored track, or choosing it again, starts the loaded element.
  useEffect(() => {
    if (autoplay && ref.current?.paused && ref.current.readyState > 0) void ref.current.play()?.catch(() => {})
  }, [autoplay, seekTo])

  useEffect(() => {
    const persist = () => {
      if (ref.current && ref.current.currentTime > 0) savePosition(track, Math.floor(ref.current.currentTime))
    }
    window.addEventListener('pagehide', persist)
    document.addEventListener('visibilitychange', persist)
    return () => {
      window.removeEventListener('pagehide', persist)
      document.removeEventListener('visibilitychange', persist)
    }
  }, [track, savePosition])

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = track.live ? 1 : rate
  }, [rate, track])

  useEffect(() => {
    const el = ref.current
    if (seekTo === null || !el || el.readyState === 0) return
    // A line written after this playback of a growing recording started lies beyond what was loaded.
    if (isRecording(track.url) && seekTo > el.duration) void playOn(el, track.url, seekTo, () => usePlayer.getState().track?.url === track.url)
    else el.currentTime = seekTo
  }, [seekTo, track])

  const Element = track.video ? 'video' : 'audio'
  const element = (
      <Element
        ref={ref}
        controls
        playsInline
        className={track.video ? 'aspect-video w-full rounded bg-black' : 'h-12 w-full max-w-md'}
        onError={() => {
          if (recovers()) return
          if (noCors === track.url) setFailed(track.url)
          else setNoCors(track.url)
        }}
        onLoadedMetadata={(e) => {
          const resume = usePlayer.getState().seekTo ?? usePlayer.getState().positions[track.id]
          if (!track.live && resume) e.currentTarget.currentTime = resume
          e.currentTarget.playbackRate = track.live ? 1 : rate
        }}
        onPlay={() => {
          setPlaying(true)
          usePlayer.setState({ sounding: true })
        }}
        onPause={(e) => {
          setPlaying(false)
          usePlayer.setState({ sounding: false })
          if (e.currentTarget.currentTime > 0) savePosition(track, Math.floor(e.currentTarget.currentTime))
        }}
        onEnded={(e) => {
          usePlayer.setState({ sounding: false })
          if (isRecording(track.url)) {
            const el = e.currentTarget
            return void playOn(el, track.url, el.currentTime, () => ref.current === el && usePlayer.getState().track?.url === track.url)
          }
          savePosition(track, 0)
          // A folder of music goes on by itself.
          if (isLocalMusic(track.url) && next) usePlayer.getState().play(next)
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget
          const now = Math.floor(el.currentTime)
          if (now !== usePlayer.getState().time) {
            setTime(now)
            if (!track.live) updatePosition(el.currentTime, el.duration, el.playbackRate)
            if (now % 5 === 0 && now > 0) savePosition(track, now)
          }
        }}
      />
  )
  return (
    <>
      {track.video ? <Sizeable title={track.title} className="w-full max-w-sm xl:max-w-none">{element}</Sizeable> : element}
      {resuming && <p role="status" className="hint w-full">{t('resuming')}</p>}
      {failed === track.url && <p role="alert" className="w-full text-sm text-red-600">{t('playError')}<OfficialPage url={track.url} /></p>}
    </>
  )
}
