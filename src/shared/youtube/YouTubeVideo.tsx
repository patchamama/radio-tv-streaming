import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../format'
import { markVideo } from '../history/store'
import { usePrefs, useT } from '../i18n/prefs'
import { TextZoom } from '../speech/TextZoom'
import { Icon } from '../components/Icon'
import { Sizeable } from '../components/Sizeable'
import { useYouTube } from './useYouTube'

interface Props {
  videoId: string
  title: string
  /** Where to play from; a new value moves the video there. */
  seek?: { time: number } | null
  onTime?: (time: number) => void
  onClose?: () => void
}

/** An embedded video with its own bar: play or pause, position, time and subtitles. */
export function YouTubeVideo({ videoId, title, seek, onTime, onClose }: Props) {
  const t = useT()
  const frame = useRef<HTMLIFrameElement>(null)
  const { state, command, listen, ready } = useYouTube(frame)
  const [subtitles, setSubtitles] = useState<string | null>(null)
  const [first] = useState(seek?.time)
  const zoom = usePrefs((s) => s.textZoom)
  // Until the player answers, the only way to move it is its address.
  const [address, setAddress] = useState(first)
  const asked = useRef(seek)
  const [last, setLast] = useState(seek)
  if (seek && seek !== last) {
    setLast(seek)
    if (!state.heard) setAddress(seek.time)
  }

  useEffect(() => {
    if (!seek || seek === asked.current) return
    asked.current = seek
    if (!ready()) return
    command('seekTo', seek.time, true)
    command('playVideo')
  })

  const time = Math.floor(state.time)
  const report = useRef(onTime)
  useEffect(() => {
    report.current = onTime
  })
  useEffect(() => {
    if (state.duration) report.current?.(time)
  }, [time, state.duration])

  const choose = (code: string) => {
    setSubtitles(code)
    if (!code) return command('unloadModule', 'captions')
    command('loadModule', 'captions')
    command('setOption', 'captions', 'track', { languageCode: code })
  }

  // The player knows sizes from -1 to 3.
  const letters = Math.min(3, Math.max(-1, Math.round((zoom - 1) / 0.4)))
  const sentLetters = useRef(0)
  useEffect(() => {
    // The usual size is only asked for after another one.
    if (subtitles && (letters || sentLetters.current)) {
      sentLetters.current = letters
      command('setOption', 'captions', 'fontSize', letters)
    }
    // Only a new size or new subtitles ask for it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letters, subtitles])

  // The player can drop the subtitles when it changes size, so the chosen ones are asked for again.
  const wanted = useRef('')
  const letterSize = useRef(letters)
  const steer = useRef(command)
  useEffect(() => {
    wanted.current = subtitles ?? ''
    letterSize.current = letters
    steer.current = command
  })
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const restore = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (!wanted.current) return
        steer.current('loadModule', 'captions')
        steer.current('setOption', 'captions', 'track', { languageCode: wanted.current })
        if (letterSize.current) steer.current('setOption', 'captions', 'fontSize', letterSize.current)
      }, 600)
    }
    document.addEventListener('fullscreenchange', restore)
    const sizes = window.ResizeObserver && new ResizeObserver(restore)
    sizes?.observe(frame.current!)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('fullscreenchange', restore)
      sizes?.disconnect()
    }
  }, [])
  const [size, setSize] = useState('normal')
  useEffect(() => {
    if (size === 'normal' && !wanted.current) return
    document.dispatchEvent(new Event('fullscreenchange'))
  }, [size])

  // The history keeps where the video is: every ten seconds, when paused and when it goes away.
  const where = useRef({ time: 0, duration: 0, saved: 0 })
  useEffect(() => {
    if (!state.duration || state.time < 1) return
    const at = where.current
    at.time = state.time
    at.duration = state.duration
    if (state.playing && Math.abs(state.time - at.saved) < 10) return
    at.saved = state.time
    markVideo(videoId, state.time, state.duration)
  }, [videoId, state.time, state.duration, state.playing])
  useEffect(() => {
    const at = where.current
    return () => {
      if (at.time) markVideo(videoId, at.time, at.duration)
    }
  }, [videoId])

  const query = `autoplay=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}${address === undefined ? '' : `&start=${address}`}`
  return (
    <Sizeable title={title} className="mb-2" onClose={onClose} onSize={setSize}>
      <iframe
        ref={frame}
        onLoad={listen}
        className="aspect-video w-full rounded"
        src={`https://www.youtube-nocookie.com/embed/${videoId}?${query}`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      {state.duration > 0 && (
        <div className="video-bar mt-1 flex flex-wrap items-center gap-2 text-sm">
          <button type="button" className="video-toggle icon-action" aria-label={t(state.playing ? 'pause' : 'play')} title={t(state.playing ? 'pause' : 'play')} onClick={() => command(state.playing ? 'pauseVideo' : 'playVideo')}>
            <Icon name={state.playing ? 'pause' : 'play'} />
          </button>
          <input type="range" className="min-w-0 flex-1 accent-accent" aria-label={t('position')} aria-valuetext={formatTime(time)} min={0} max={Math.floor(state.duration)} value={Math.min(time, Math.floor(state.duration))} onChange={(e) => command('seekTo', Number(e.target.value), true)} />
          <span className="shrink-0 font-mono tabular-nums">{formatTime(time)} / {formatTime(state.duration)}</span>
          {state.tracks.length > 0 && (
            <div className="subtitle-row">
            <label className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0">{t('subtitles')}</span>
              <select className="field min-w-0 flex-1" value={subtitles ?? state.track} onChange={(e) => choose(e.target.value)}>
                <option value="">{t('subtitlesOff')}</option>
                {state.tracks.map((s) => (
                  <option key={s.languageCode} value={s.languageCode}>{s.displayName || s.languageCode}</option>
                ))}
              </select>
            </label>
            {(subtitles ?? state.track) && <TextZoom compact />}
            </div>
          )}
        </div>
      )}
    </Sizeable>
  )
}
