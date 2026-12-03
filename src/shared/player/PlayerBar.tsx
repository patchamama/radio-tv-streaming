import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n/prefs'
import { BookmarkForm } from '../library/BookmarkForm'
import { FavoriteButton } from '../library/FavoriteButton'
import { usePlayer } from './store'

const isHls = (url: string) => url.split('?')[0].endsWith('.m3u8')

export function PlayerBar() {
  const t = useT()
  const { track, rate, setRate, setTime, savePosition, stop, seekTo } = usePlayer()
  const ref = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState<string | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !track) return
    let destroy: (() => void) | undefined
    let cancelled = false
    const start = () => void el.play()?.catch(() => {})
    if (isHls(track.url) && !el.canPlayType('application/vnd.apple.mpegurl')) {
      void import('hls.js').then(({ default: Hls }) => {
        if (cancelled) return
        const hls = new Hls()
        hls.loadSource(track.url)
        hls.attachMedia(el)
        destroy = () => hls.destroy()
        start()
      })
    } else {
      el.src = track.url
      start()
    }
    return () => {
      cancelled = true
      destroy?.()
    }
  }, [track])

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
      className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-300 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{track.title}</p>
          <p className="truncate text-sm opacity-70">{track.live ? t('live') : track.subtitle}</p>
          {failed === track.url && <p role="alert" className="text-sm text-red-600">{t('playError')}</p>}
        </div>
        <video
          ref={ref}
          controls
          playsInline
          className={track.video ? 'aspect-video w-full max-w-sm rounded bg-black' : 'h-12 w-full max-w-md'}
          onError={() => setFailed(track.url)}
          onLoadedMetadata={(e) => {
            const resume = usePlayer.getState().seekTo ?? usePlayer.getState().positions[track.id]
            if (!track.live && resume) e.currentTarget.currentTime = resume
            e.currentTarget.playbackRate = track.live ? 1 : rate
          }}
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
        <button className="btn" onClick={stop}>{t('close')}</button>
        {!track.live && <BookmarkForm key={track.id} track={track} />}
      </div>
    </section>
  )
}
