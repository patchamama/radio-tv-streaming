import { sharedTrack } from '../share/link'
import { ShareButton } from '../share/ShareButton'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { DownloadButton } from '../offline/DownloadButton'
import { archiveFiles } from '../archive'
import { ItemCard } from './ItemCard'
import { parseFeed } from '../feeds/parse'
import { readText } from '../feeds/read'
import { usePrefs, useT } from '../i18n/prefs'
import { FavoriteButton } from '../library/FavoriteButton'
import { usePlayer } from '../player/store'
import { ArticleLink } from './ArticleLink'
import { CardImage } from './CardImage'
import { FileList } from './FileList'
import { Marquee } from './Marquee'
import { NowBadge, usePlayingCard } from './NowBadge'
import { PlayButton } from './PlayButton'
import { YouTubeMark } from './YouTubeMark'
import { SpotifyEpisodes } from './SpotifyEpisodes'
import type { Result } from '../result'

export function ResultCard({ result: r }: { result: Result }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const play = usePlayer((s) => s.play)
  const [open, setOpen] = useState(false)
  const [picking, setPicking] = useState(false)
  const episodes = useQuery({
    queryKey: ['feed', r.feedUrl],
    enabled: open && !!r.feedUrl,
    queryFn: async () => {
      const res = await fetch(r.feedUrl!)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return parseFeed(await readText(res), r.id, 15)
    },
  })
  const files = useQuery({ queryKey: ['archive', r.archiveId], enabled: open && !!r.archiveId, queryFn: () => archiveFiles(r.archiveId!) })
  const favorite = r.track ?? { id: r.id, title: r.title, subtitle: r.subtitle, url: r.link ?? '', live: false, page: true }
  const playing = usePlayingCard(r.track?.url ?? (r.videoId || r.embedUrl ? favorite.url : undefined))
  const watching = usePlayer((s) => (r.videoId ? s.track?.videoId === r.videoId : !!r.embedUrl && s.track?.embed === r.embedUrl))
  // Its own address: the same one as the account player would keep that one on screen.
  const playEmbed = () => play({ id: r.id, title: r.title, subtitle: r.subtitle, url: r.link ?? r.embedUrl!, live: false, page: true, embed: r.embedUrl })
  const meta = [
    r.subtitle,
    r.date && new Date(r.date).toLocaleDateString(lang, { dateStyle: 'medium' }),
    r.plays !== undefined && `${r.plays.toLocaleString(lang)} ${t('plays')}`,
    r.duration,
    r.episodes !== undefined && `${r.episodes} ${t('episodes')}`,
    r.subscribers !== undefined && `${r.subscribers.toLocaleString(lang)} ${t('subscribers')}`,
  ].filter(Boolean)
  return (
    <li className={`card relative${playing.className}`} aria-current={playing.current}>
      {playing.on && <NowBadge />}
      {favorite.url && <FavoriteButton track={favorite} corner />}
      <CardImage />
      <h3 className="min-h-8 min-w-0 pr-12 font-semibold"><Marquee text={r.title} /></h3>
      <p className="flex items-center gap-2 text-sm">
        {r.videoId && <YouTubeMark />}
        <span className="opacity-70">{meta.join(' — ')}</span>
      </p>
      {r.summary && <p className="mt-1 line-clamp-3 text-sm">{r.summary}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {r.track && <PlayButton label={`${t('play')} ${r.title}`} name={r.title} url={r.track.url} onClick={() => play(r.track!)} />}
        {r.videoId && !watching && <PlayButton label={`${t('play')} ${r.title}`} onClick={() => play({ ...favorite, videoId: r.videoId })} />}
        {!r.videoId && r.embedUrl && !r.track && !watching && <PlayButton label={`${t('play')} ${r.title}`} onClick={playEmbed} />}
        {r.track && <DownloadButton track={r.track} />}
        {(r.feedUrl || r.archiveId) && (
          <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>{t('episodes')}</button>
        )}
        {r.spotifyShow && (
          <button type="button" className="btn" aria-expanded={picking} onClick={() => setPicking(!picking)}>{t('episodes')}</button>
        )}
        {r.track && r.embedUrl && !watching && (
          // Without Premium, Spotify's own embedded player offers what the account allows.
          <button type="button" className="btn" onClick={playEmbed}>{t('spotifyEmbed')}</button>
        )}
        {r.link && <ArticleLink href={r.link} title={r.title} />}
        {(r.videoId || r.track || r.link) && <ShareButton item={r.videoId ? { title: r.title, from: r.subtitle, yt: r.videoId } : r.track ? sharedTrack(r.track) : { title: r.title, from: r.subtitle, page: r.link }} />}
      </div>
      {picking && r.spotifyShow && <SpotifyEpisodes show={r.spotifyShow.id} account={r.spotifyShow.account} market={r.spotifyShow.market} title={r.title} />}
      {open && (
        <>
          {(episodes.isError || files.isError) && <p role="status" className="mt-2 text-sm">{t('loadError')}</p>}
          {episodes.data && <ul className="mt-2 space-y-2">{episodes.data.map((i) => <ItemCard key={i.id} item={i} sourceName={r.title} />)}</ul>}
          {files.data && <FileList id={r.id} title={r.title} link={r.link} files={files.data} />}
        </>
      )}
    </li>
  )
}
