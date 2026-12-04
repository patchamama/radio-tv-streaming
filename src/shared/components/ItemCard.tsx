import { sharedTrack } from '../share/link'
import { ShareButton } from '../share/ShareButton'
import { useId, useState } from 'react'
import { useHistory } from '../history/store'
import { DownloadButton } from '../offline/DownloadButton'
import { formatWhen } from '../format'
import { useT, usePrefs } from '../i18n/prefs'
import { FavoriteButton } from '../library/FavoriteButton'
import { usePlayer } from '../player/store'
import type { FeedItem } from '../types'
import { ArticleLink } from './ArticleLink'
import { ChannelLink } from './ChannelLink'
import { ChapterList } from './ChapterList'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { Marquee } from './Marquee'
import { NowBadge, usePlayingCard } from './NowBadge'
import { PlayButton } from './PlayButton'
import { YouTubeMark } from './YouTubeMark'
import { YouTubeVideo } from '../youtube/YouTubeVideo'

interface Props {
  item: FeedItem
  sourceName: string
  logo?: string
  /** Set for episodes of a listed source: 'open' offers its whole channel, 'here' means it is on screen. */
  channel?: 'open' | 'here'
}

export function ItemCard({ item, sourceName, logo, channel }: Props) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const play = usePlayer((s) => s.play)
  const [embed, setEmbed] = useState(false)
  // The time chosen in the index, and where the video is playing.
  const [seek, setSeek] = useState<{ time: number } | null>(null)
  const [time, setTime] = useState<number | null>(null)
  const [index, setIndex] = useState(false)
  const indexId = useId()
  const chapters = item.videoId ? (item.chapters ?? []) : []
  const position = time ?? seek?.time
  const current = embed && position !== undefined ? (chapters.findLast((c) => c.time <= position)?.time ?? null) : null
  const track = item.audioUrl
    ? { id: item.id, title: item.title, subtitle: sourceName, url: item.audioUrl, live: false, link: item.link, logo, ...(channel && { channel: item.sourceId }) }
    : null
  const favorite = track ?? { id: item.id, title: item.title, subtitle: sourceName, url: item.link, live: false, page: true, logo }
  const playing = usePlayingCard(item.audioUrl)
  const meta = [
    formatWhen(item.date, lang),
    item.views !== undefined && `${item.views.toLocaleString(lang)} ${t('views')}`,
    item.duration,
  ].filter(Boolean)
  const playVideo = () => {
    usePlayer.getState().stop()
    if (!embed) useHistory.getState().see({ track: favorite, videoId: item.videoId })
    setEmbed(true)
  }
  return (
    <li data-channel={item.sourceId} className={`card relative flex flex-col overflow-hidden${playing.className}`} aria-current={playing.current}>
      {playing.on && <NowBadge />}
      {favorite.url && <FavoriteButton track={favorite} corner />}
      {embed ? (
        <YouTubeVideo videoId={item.videoId!} title={item.title} seek={seek} onTime={setTime} onClose={() => { setEmbed(false); setSeek(null); setTime(null) }} />
      ) : (
        item.image && (
          <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="mb-2 aspect-video w-full rounded object-cover"
            onError={(e) => (e.currentTarget.hidden = true)} />
        )
      )}
      <p className="mb-1 flex min-h-8 items-center gap-2 pr-12 text-xs font-semibold uppercase tracking-wide text-accent-text">
        <Logo src={logo} name={sourceName} size={24} />
        {sourceName}
        {item.videoId && <YouTubeMark />}
      </p>
      <h3 className="font-semibold"><Marquee text={item.title} /></h3>
      <p className="text-sm opacity-70">{meta.join(' — ')}</p>
      {item.summary && <p className="mt-1 line-clamp-3 text-sm">{item.summary}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
        {track && <PlayButton label={`${t('listen')} ${item.title}`} name={item.title} url={track.url} onClick={() => play(track)} />}
        {item.videoId && !embed && <PlayButton label={`${t('watch')} ${item.title}`} onClick={playVideo} />}
        {track && <DownloadButton track={track} />}
        {channel === 'open' && <ChannelLink id={item.sourceId} name={sourceName} />}
        {chapters.length > 0 && (
          <button type="button" className="icon-action aria-expanded:ring-2 aria-expanded:ring-accent" aria-expanded={index} aria-controls={indexId} aria-label={`${t('index')}: ${item.title}`} title={t('index')} onClick={() => setIndex(!index)}>
            <Icon name="index" />
          </button>
        )}
        {item.link && <ArticleLink href={item.link} title={item.title} />}
        <ShareButton item={{ ...(item.videoId ? { title: item.title, from: sourceName, logo, yt: item.videoId } : track ? sharedTrack(track) : { title: item.title, from: sourceName, logo, page: item.link }), channel: item.sourceId || undefined }} />
      </div>
      {index && chapters.length > 0 && (
        <ChapterList id={indexId} chapters={chapters} current={current} onChoose={(chosen) => { setSeek({ time: chosen }); setTime(chosen); playVideo() }} />
      )}
    </li>
  )
}
