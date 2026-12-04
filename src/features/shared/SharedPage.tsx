import { useState } from 'react'
import { AddSharedSource } from './AddSharedSource'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { ArticleLink } from '../../shared/components/ArticleLink'
import { ChannelLink } from '../../shared/components/ChannelLink'
import { FrameVideo } from '../../shared/components/FrameVideo'
import { ItemCard } from '../../shared/components/ItemCard'
import { Logo } from '../../shared/components/Logo'
import { NowBadge, usePlayingCard } from '../../shared/components/NowBadge'
import { PlayButton } from '../../shared/components/PlayButton'
import { useT } from '../../shared/i18n/prefs'
import { FavoriteButton } from '../../shared/library/FavoriteButton'
import { usePlayer } from '../../shared/player/store'
import { parseShared, type Shared } from '../../shared/share/link'
import { ShareButton } from '../../shared/share/ShareButton'
import type { Track } from '../../shared/types'

/** What somebody sent: the address carries everything needed to show and play it. */
export function SharedPage() {
  const t = useT()
  const item = parseShared(window.location.search)
  return (
    <>
      <h2 className="mb-3 text-lg font-semibold">{t('sharedWithYou')}</h2>
      {!item && <p role="status">{t('brokenLink')}</p>}
      {item && (
        <>
          <ul className="cards">
            {item.yt ? (
              <ItemCard
                sourceName={item.from ?? 'YouTube'}
                logo={item.logo}
                item={{ id: `yt:${item.yt}`, sourceId: item.channel ?? '', title: item.title, summary: '', videoId: item.yt, link: `https://www.youtube.com/watch?v=${item.yt}`, image: `https://i.ytimg.com/vi/${item.yt}/hqdefault.jpg` }}
              />
            ) : (
              <SharedCard item={item} />
            )}
          </ul>
          <AddSharedSource item={item} />
        </>
      )}
    </>
  )
}

function SharedCard({ item }: { item: Shared }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const listed = useCatalog().data?.find((s) => s.id === item.channel)
  const playing = usePlayingCard(item.url)
  const track: Track | null = item.url
    ? { id: item.id ?? item.url, title: item.title, subtitle: item.from, url: item.url, live: !!item.live, video: item.video, link: item.page, logo: item.logo, channel: item.channel }
    : null
  const favorite = track ?? { id: item.embed ?? item.page!, title: item.title, subtitle: item.from, url: item.page ?? item.embed!, live: false, page: true, logo: item.logo }
  return (
    <li className={`card relative${playing.className}`} aria-current={playing.current}>
      {playing.on && <NowBadge />}
      <FavoriteButton track={favorite} corner />
      {open && item.embed && <FrameVideo src={item.embed} title={item.title} onClose={() => setOpen(false)} />}
      <div className="flex items-center gap-3 pr-12">
        <Logo src={item.logo} name={item.from ?? item.title} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{item.title}</h3>
          {item.from && <p className="text-sm opacity-70">{item.from}</p>}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {track && <PlayButton label={`${t('play')} ${item.title}`} name={item.title} url={track.url} onClick={() => usePlayer.getState().play(track)} />}
        {!track && item.embed && !open && <PlayButton label={`${t('play')} ${item.title}`} onClick={() => { usePlayer.getState().stop(); setOpen(true) }} />}
        {item.page && <ArticleLink href={item.page} title={item.title} />}
        {listed?.kind === 'podcast' && <ChannelLink id={listed.id} name={listed.name} />}
        <ShareButton item={item} />
      </div>
    </li>
  )
}
