import { sharedTrack } from '../share/link'
import { ShareButton } from '../share/ShareButton'
import { useId, useState } from 'react'
import { DownloadButton } from '../offline/DownloadButton'
import { formatWhen } from '../format'
import { useT, usePrefs } from '../i18n/prefs'
import { FavoriteButton } from '../library/FavoriteButton'
import { usePlayer } from '../player/store'
import type { FeedItem } from '../types'
import { ArticleLink } from './ArticleLink'
import { CardImage } from './CardImage'
import { ChannelLink } from './ChannelLink'
import { ChapterList } from './ChapterList'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { Marquee } from './Marquee'
import { NowBadge, usePlayingCard } from './NowBadge'
import { PlayButton } from './PlayButton'
import { YouTubeMark } from './YouTubeMark'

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
  const watching = usePlayer((s) => !!item.videoId && s.track?.videoId === item.videoId)
  // Where the video is in the player, while it is this one.
  const time = usePlayer((s) => (item.videoId && s.track?.videoId === item.videoId ? Math.floor(s.time) : null))
  const [index, setIndex] = useState(false)
  const indexId = useId()
  const chapters = item.videoId ? (item.chapters ?? []) : []
  const current = time === null ? null : (chapters.findLast((c) => c.time <= time)?.time ?? null)
  const track = item.audioUrl
    ? { id: item.id, title: item.title, subtitle: sourceName, url: item.audioUrl, live: false, link: item.link, logo, ...(channel && { channel: item.sourceId }) }
    : null
  const favorite = track ?? { id: item.id, title: item.title, subtitle: sourceName, url: item.link, live: false, page: true, logo }
  const playing = usePlayingCard(item.audioUrl ?? (item.videoId ? item.link : undefined))
  const meta = [
    formatWhen(item.date, lang),
    item.views !== undefined && `${item.views.toLocaleString(lang)} ${t('views')}`,
    item.duration,
  ].filter(Boolean)
  const playVideo = (at?: number) => play({ ...favorite, videoId: item.videoId }, at)
  return (
    <li data-channel={item.sourceId} className={`card relative flex flex-col overflow-hidden${playing.className}`} aria-current={playing.current}>
      {playing.on && <NowBadge />}
      {favorite.url && <FavoriteButton track={favorite} corner />}
      <CardImage src={item.image} />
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
        {item.videoId && !watching && <PlayButton label={`${t('watch')} ${item.title}`} onClick={() => playVideo()} />}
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
        <ChapterList id={indexId} chapters={chapters} current={current} onChoose={playVideo} />
      )}
    </li>
  )
}
