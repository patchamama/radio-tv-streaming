import { useState } from 'react'
import { ArticleLink } from '../../shared/components/ArticleLink'
import { FrameVideo } from '../../shared/components/FrameVideo'
import { Logo } from '../../shared/components/Logo'
import { Marquee } from '../../shared/components/Marquee'
import { NowBadge, usePlayingCard } from '../../shared/components/NowBadge'
import { PlayButton } from '../../shared/components/PlayButton'
import { YouTubeMark } from '../../shared/components/YouTubeMark'
import { formatTime } from '../../shared/format'
import { ChannelLink } from '../../shared/components/ChannelLink'
import { DownloadButton } from '../../shared/offline/DownloadButton'
import { useHistory, type Seen } from '../../shared/history/store'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { usePlayer } from '../../shared/player/store'
import { YouTubeVideo } from '../../shared/youtube/YouTubeVideo'

export function HistoryPage() {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const entries = useHistory((s) => s.entries)
  const [asking, setAsking] = useState(false)
  const days = new Map<string, Seen[]>()
  for (const entry of entries) {
    const day = new Date(entry.at).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    days.set(day, [...(days.get(day) ?? []), entry])
  }
  if (!entries.length) return <p className="opacity-70">{t('noHistory')}</p>
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {asking ? (
          <>
            <button type="button" className="btn-primary" onClick={() => { useHistory.getState().clear(); setAsking(false) }}>{t('confirmClear')}</button>
            <button type="button" className="btn" onClick={() => setAsking(false)}>{t('cancel')}</button>
          </>
        ) : (
          <button type="button" className="btn" onClick={() => setAsking(true)}>{t('clearHistory')}</button>
        )}
      </div>
      {[...days].map(([day, seen]) => (
        <section key={day} className="mb-6">
          <h3 className="mb-2 text-lg font-semibold first-letter:uppercase">{day}</h3>
          <ul className="cards" aria-label={day}>
            {seen.map((entry) => (
              <SeenCard key={`${entry.at}:${entry.track.id}`} entry={entry} />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

function SeenCard({ entry }: { entry: Seen }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  // Where the open video was asked to start; it stays while the saved position moves on.
  const [from, setFrom] = useState<{ time: number } | null>(null)
  const [open, setOpen] = useState(false)
  const { track, videoId, embed, position } = entry
  const playing = usePlayingCard(track.page ? undefined : track.url)
  const link = track.page ? track.url : track.link
  const inPage = !!(videoId || embed)
  return (
    <li className={`card relative${playing.className}`} aria-current={playing.current}>
      {playing.on && <NowBadge />}
      {open && videoId && <YouTubeVideo videoId={videoId} title={track.title} seek={from} onClose={() => setOpen(false)} />}
      {open && !videoId && embed && <FrameVideo src={embed} title={track.title} onClose={() => setOpen(false)} />}
      <div className="flex items-center gap-3">
        <time className="shrink-0 font-mono text-sm font-semibold tabular-nums" dateTime={new Date(entry.at).toISOString()}>
          {new Date(entry.at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
        </time>
        <Logo src={track.logo} name={track.title} />
        {videoId && <YouTubeMark />}
        <div className="min-w-0 flex-1">
          <h4 className="font-semibold"><Marquee text={track.title} /></h4>
          {track.subtitle && <p className="truncate text-sm opacity-70">{track.subtitle}</p>}
          {!!position && <p className="text-sm font-medium text-accent-text">{t('stoppedAt')} {formatTime(position)}</p>}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {inPage && !open && <PlayButton label={`${t('play')} ${track.title}`} onClick={() => { usePlayer.getState().stop(); setFrom(position ? { time: position } : null); setOpen(true) }} />}
        {!inPage && !track.page && <PlayButton label={`${t('play')} ${track.title}`} name={track.title} url={track.url} onClick={() => usePlayer.getState().play(track, position || undefined)} />}
        {!inPage && <DownloadButton track={track} />}
        {track.channel && <ChannelLink id={track.channel} name={track.subtitle ?? track.title} />}
        {link && <ArticleLink href={link} title={track.title} />}
        <button type="button" className="btn ml-auto" aria-label={`${t('delete')}: ${track.title}`} onClick={() => useHistory.getState().forget(entry)}>{t('delete')}</button>
      </div>
    </li>
  )
}
