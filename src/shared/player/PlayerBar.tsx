import { useState, type ReactNode } from 'react'
import { Icon } from '../components/Icon'
import { LiveNow } from '../components/LiveNow'
import { Logo } from '../components/Logo'
import { Marquee } from '../components/Marquee'
import { Labeled } from '../components/Labeled'
import { usePrefs, useT } from '../i18n/prefs'
import { BookmarkForm } from '../library/BookmarkForm'
import { FavoriteButton } from '../library/FavoriteButton'
import { DownloadButton } from '../offline/DownloadButton'
import type { Track } from '../types'
import { isSpotifyUri } from '../spotify-play'
import { PLAYER_CLASS } from './layout'
import { MediaPlayer } from './MediaPlayer'
import { SpotifyPlayer } from './SpotifyPlayer'
import { usePlayer } from './store'

export function PlayerBar({ tools, below }: { tools?: (track: Track) => ReactNode; below?: (track: Track) => ReactNode }) {
  const t = useT()
  const { track, rate, setRate, stop, autoplay } = usePlayer()
  const [expanded, setExpanded] = useState(false)
  const position = usePrefs((s) => s.playerPosition)

  if (!track) return null
  const spotify = isSpotifyUri(track.url)
  return (
    <section
      aria-label={t('player')}
      className={`safe-bottom fixed inset-x-0 bottom-0 z-10 max-h-[60vh] overflow-y-auto border-t border-slate-300 bg-white p-3 dark:border-slate-700 dark:bg-slate-900 ${PLAYER_CLASS[position]}`}
    >
      <div className={`mx-auto flex max-w-6xl flex-wrap items-center gap-3 ${position === 'left' || position === 'right' ? 'md:content-start' : ''}`}>
        {track.logo && <Logo src={track.logo} name={track.title} />}
        <div className="min-w-0 flex-1">
          <p className="font-semibold"><Marquee text={track.title} /></p>
          {track.live && <LiveNow guide={track.nowPlaying} />}
          <p className="truncate text-sm opacity-70">{[!track.live && track.subtitle, !autoplay && t('resume')].filter(Boolean).join(' — ')}</p>
        </div>
        {spotify ? <SpotifyPlayer key={track.url} track={track} /> : <MediaPlayer track={track} />}
        <FavoriteButton track={track} />
        <button className="btn" aria-expanded={expanded} aria-controls="player-options" onClick={() => setExpanded(!expanded)}>
          <Labeled icon={<span className={`inline-block ${expanded ? 'rotate-180' : ''}`}><Icon name="more" /></span>} text={t('options')} />
        </button>
        <button className="btn" onClick={stop}>{t('close')}</button>
        {below?.(track)}
        {/* Hidden rather than unmounted, so a running transcription survives folding. */}
        <div id="player-options" className={`w-full flex-wrap items-center gap-3 ${expanded ? 'flex' : 'hidden'}`}>
          {!track.live && !spotify && (
            <label className="text-sm">
              {t('speed')}{' '}
              <select className="field" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
                {[0.75, 0.9, 1, 1.25, 1.5, 2].map((r) => (
                  <option key={r} value={r}>{r}×</option>
                ))}
              </select>
            </label>
          )}
          {!track.live && !spotify && <DownloadButton key={track.url} track={track} />}
          {!track.live && <BookmarkForm key={track.id} track={track} />}
          {!spotify && tools?.(track)}
        </div>
      </div>
    </section>
  )
}
