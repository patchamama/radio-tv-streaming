import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../format'
import { useT } from '../i18n/prefs'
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

  const query = `autoplay=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}${address === undefined ? '' : `&start=${address}`}`
  return (
    <Sizeable title={title} className="mb-2" onClose={onClose}>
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
          <button type="button" className="icon-action" aria-label={t(state.playing ? 'pause' : 'play')} title={t(state.playing ? 'pause' : 'play')} onClick={() => command(state.playing ? 'pauseVideo' : 'playVideo')}>
            <Icon name={state.playing ? 'pause' : 'play'} />
          </button>
          <input type="range" className="min-w-0 flex-1 accent-accent" aria-label={t('position')} aria-valuetext={formatTime(time)} min={0} max={Math.floor(state.duration)} value={Math.min(time, Math.floor(state.duration))} onChange={(e) => command('seekTo', Number(e.target.value), true)} />
          <span className="shrink-0 font-mono tabular-nums">{formatTime(time)} / {formatTime(state.duration)}</span>
          {state.tracks.length > 0 && (
            <label className="flex w-full items-center gap-2">
              {t('subtitles')}
              <select className="field min-w-0 flex-1" value={subtitles ?? state.track} onChange={(e) => choose(e.target.value)}>
                <option value="">{t('subtitlesOff')}</option>
                {state.tracks.map((s) => (
                  <option key={s.languageCode} value={s.languageCode}>{s.displayName || s.languageCode}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
    </Sizeable>
  )
}
