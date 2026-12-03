import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../components/Icon'
import { Labeled } from '../components/Labeled'
import { useT } from '../i18n/prefs'
import { DownloadButton } from '../offline/DownloadButton'
import { offlineUrl } from '../offline/downloads'
import { BookmarkForm } from '../library/BookmarkForm'
import { FavoriteButton } from '../library/FavoriteButton'
import type { Track } from '../types'
import { playerElement } from './element'
import { usePlayer } from './store'

const isHls = (url: string) => url.split('?')[0].endsWith('.m3u8')

export function PlayerBar({ tools }: { tools?: (track: Track) => ReactNode }) {
  const t = useT()
  const { track, rate, setRate, setTime, savePosition, stop, seekTo } = usePlayer()
  const ref = useRef<HTMLVideoElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  // Sources are first requested with CORS so their audio can be transcribed; those that refuse are replayed without it.
  const [noCors, setNoCors] = useState<string | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !track) return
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
    if (isHls(track.url) && !el.canPlayType('application/vnd.apple.mpegurl')) {
      void import('hls.js').then(({ default: Hls }) => {
        if (cancelled) return
        const hls = new Hls()
        hls.loadSource(track.url)
        hls.attachMedia(el)
        destroy = () => hls.destroy()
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
  }, [track, noCors])

  // Pressing play on a restored track, or choosing it again, starts the loaded element.
  const autoplay = usePlayer((s) => s.autoplay)
  useEffect(() => {
    if (autoplay && ref.current?.paused && ref.current.readyState > 0) void ref.current.play()?.catch(() => {})
  }, [autoplay, seekTo])

  useEffect(() => {
    const persist = () => {
      const { track: current } = usePlayer.getState()
      if (current && ref.current && ref.current.currentTime > 0) savePosition(current, Math.floor(ref.current.currentTime))
    }
    window.addEventListener('pagehide', persist)
    document.addEventListener('visibilitychange', persist)
    return () => {
      window.removeEventListener('pagehide', persist)
      document.removeEventListener('visibilitychange', persist)
    }
  }, [savePosition])

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = track?.live ? 1 : rate
  }, [rate, track])

  useEffect(() => {
    if (seekTo !== null && ref.current && ref.current.readyState > 0) ref.current.currentTime = seekTo
  }, [seekTo])

  if (!track) return null
  return (
    <section
      aria-label={t('player')}
      className="safe-bottom fixed inset-x-0 bottom-0 z-10 max-h-[60vh] overflow-y-auto border-t border-slate-300 bg-white p-3 xl:left-auto xl:top-0 xl:max-h-none xl:w-[26rem] xl:border-l xl:border-t-0 dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 xl:content-start">
        <div className="min-w-0 basis-full sm:basis-0 sm:flex-1 xl:basis-full">
          <p className="truncate font-semibold">{track.title}</p>
          <p className="truncate text-sm opacity-70">{[track.live ? t('live') : track.subtitle, !autoplay && t('resume')].filter(Boolean).join(' — ')}</p>
          {failed === track.url && <p role="alert" className="text-sm text-red-600">{t('playError')}</p>}
        </div>
        <video
          ref={ref}
          controls
          playsInline
          className={track.video ? 'aspect-video w-full max-w-sm rounded bg-black xl:max-w-none' : 'h-12 w-full max-w-md'}
          onError={() => (noCors === track.url ? setFailed(track.url) : setNoCors(track.url))}
          onLoadedMetadata={(e) => {
            const resume = usePlayer.getState().seekTo ?? usePlayer.getState().positions[track.id]
            if (!track.live && resume) e.currentTarget.currentTime = resume
            e.currentTarget.playbackRate = track.live ? 1 : rate
          }}
          onPause={(e) => {
            if (e.currentTarget.currentTime > 0) savePosition(track, Math.floor(e.currentTarget.currentTime))
          }}
          onEnded={() => savePosition(track, 0)}
          onTimeUpdate={(e) => {
            const now = Math.floor(e.currentTarget.currentTime)
            if (now !== usePlayer.getState().time) {
              setTime(now)
              if (now % 5 === 0 && now > 0) savePosition(track, now)
            }
          }}
        />
        {!track.live && (
          <label className="text-sm">
            {t('speed')}{' '}
            <select className="field" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
              {[0.75, 0.9, 1, 1.25, 1.5, 2].map((r) => (
                <option key={r} value={r}>{r}×</option>
              ))}
            </select>
          </label>
        )}
        <FavoriteButton track={track} />
        <button className="btn" aria-expanded={expanded} aria-controls="player-options" onClick={() => setExpanded(!expanded)}>
          <Labeled icon={<span className={`inline-block ${expanded ? 'rotate-180' : ''}`}><Icon name="more" /></span>} text={t('options')} />
        </button>
        <button className="btn" onClick={stop}>{t('close')}</button>
        {/* Hidden rather than unmounted, so a running transcription survives folding. */}
        <div id="player-options" className={`w-full flex-wrap items-center gap-3 ${expanded ? 'flex' : 'hidden'}`}>
          {!track.live && (
            <label className="text-sm">
              {t('speed')}{' '}
              <select className="field" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
                {[0.75, 0.9, 1, 1.25, 1.5, 2].map((r) => (
                  <option key={r} value={r}>{r}×</option>
                ))}
              </select>
            </label>
          )}
          <FavoriteButton track={track} />
          {!track.live && <DownloadButton key={track.url} track={track} />}
          {!track.live && <DownloadButton key={track.url} track={track} />}
          {!track.live && <BookmarkForm key={track.id} track={track} />}
          {tools?.(track)}
        </div>
      </div>
    </section>
  )
}
