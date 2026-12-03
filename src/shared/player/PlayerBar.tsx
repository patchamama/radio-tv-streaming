import { useState, type ReactNode } from 'react'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { Labeled } from '../components/Labeled'
import { useT } from '../i18n/prefs'
import { BookmarkForm } from '../library/BookmarkForm'
import { FavoriteButton } from '../library/FavoriteButton'
import { DownloadButton } from '../offline/DownloadButton'
import type { Track } from '../types'
import { MediaPlayer } from './MediaPlayer'
import { usePlayer } from './store'

export function PlayerBar({ tools }: { tools?: (track: Track) => ReactNode }) {
  const t = useT()
  const { track, rate, setRate, stop, autoplay } = usePlayer()
  const [expanded, setExpanded] = useState(false)

  if (!track) return null
  return (
    <section
      aria-label={t('player')}
      className="safe-bottom fixed inset-x-0 bottom-0 z-10 max-h-[60vh] overflow-y-auto border-t border-slate-300 bg-white p-3 xl:left-auto xl:top-0 xl:max-h-none xl:w-[26rem] xl:border-l xl:border-t-0 dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 xl:content-start">
        {track.logo && <Logo src={track.logo} name={track.title} />}
        <div className="min-w-0 flex-1 sm:basis-0 xl:basis-0">
          <p className="truncate font-semibold">{track.title}</p>
          <p className="truncate text-sm opacity-70">{[track.live ? t('live') : track.subtitle, !autoplay && t('resume')].filter(Boolean).join(' — ')}</p>
        </div>
        <MediaPlayer track={track} />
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
          {!track.live && <DownloadButton key={track.url} track={track} />}
          {!track.live && <BookmarkForm key={track.id} track={track} />}
          {tools?.(track)}
        </div>
      </div>
    </section>
  )
}
