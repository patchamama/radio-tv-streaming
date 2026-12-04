import { useState } from 'react'
import { formatWhen } from '../format'
import { useT, usePrefs } from '../i18n/prefs'
import { FavoriteButton } from '../library/FavoriteButton'
import { usePlayer } from '../player/store'
import type { FeedItem } from '../types'
import { ArticleLink } from './ArticleLink'
import { Logo } from './Logo'
import { Marquee } from './Marquee'
import { NowBadge, usePlayingCard } from './NowBadge'
import { PlayButton } from './PlayButton'

export function ItemCard({ item, sourceName, logo }: { item: FeedItem; sourceName: string; logo?: string }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const play = usePlayer((s) => s.play)
  const [embed, setEmbed] = useState(false)
  const track = item.audioUrl
    ? { id: item.id, title: item.title, subtitle: sourceName, url: item.audioUrl, live: false, link: item.link, logo }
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
    setEmbed(true)
  }
  return (
    <li className={`card relative flex flex-col overflow-hidden${playing.className}`} aria-current={playing.current}>
      {playing.on && <NowBadge />}
      {favorite.url && <FavoriteButton track={favorite} corner />}
      {embed ? (
        <iframe
          className="mb-2 aspect-video w-full rounded"
          src={`https://www.youtube-nocookie.com/embed/${item.videoId}?autoplay=1`}
          title={item.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        />
      ) : (
        item.image && (
          <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="mb-2 aspect-video w-full rounded object-cover"
            onError={(e) => (e.currentTarget.hidden = true)} />
        )
      )}
      <p className="mb-1 flex min-h-8 items-center gap-2 pr-12 text-xs font-semibold uppercase tracking-wide text-accent-text">
        <Logo src={logo} name={sourceName} size={24} />
        {sourceName}
      </p>
      <h3 className="font-semibold"><Marquee text={item.title} /></h3>
      <p className="text-sm opacity-70">{meta.join(' — ')}</p>
      {item.summary && <p className="mt-1 line-clamp-3 text-sm">{item.summary}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
        {track && <PlayButton label={`${t('listen')} ${item.title}`} onClick={() => play(track)} />}
        {item.videoId && !embed && <PlayButton label={`${t('watch')} ${item.title}`} onClick={playVideo} />}
        {item.link && <ArticleLink href={item.link} title={item.title} />}
      </div>
    </li>
  )
}
