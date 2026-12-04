import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { archiveFiles } from '../../shared/archive'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { ArticleLink } from '../../shared/components/ArticleLink'
import { ChannelLink } from '../../shared/components/ChannelLink'
import { FileList } from '../../shared/components/FileList'
import { LibraryLink } from '../../shared/components/LibraryLink'
import { Logo } from '../../shared/components/Logo'
import { PlayButton } from '../../shared/components/PlayButton'
import { YouTubeMark } from '../../shared/components/YouTubeMark'
import { useT } from '../../shared/i18n/prefs'
import { FavoriteButton } from '../../shared/library/FavoriteButton'
import type { Favorite } from '../../shared/library/store'
import { DownloadButton } from '../../shared/offline/DownloadButton'
import { usePlayer } from '../../shared/player/store'
import { sharedTrack } from '../../shared/share/link'
import { ShareButton } from '../../shared/share/ShareButton'
import { archiveId, playable } from './playable'

/** A favourite. Whatever can be heard or watched plays in the player, apart from the list. */
export function FavoriteCard({ favorite }: { favorite: Favorite }) {
  const t = useT()
  const { track } = favorite
  const current = usePlayer((s) => s.track?.id === track.id)
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const how = playable(track)
  const book = archiveId(track)
  const files = useQuery({ queryKey: ['archive', book], enabled: open && !!book, queryFn: () => archiveFiles(decodeURIComponent(book!)) })
  // A channel saved as favourite is explored here, not only on its own site.
  const source = useCatalog().data?.find((s) => s.id === track.id)
  const channel = track.page && source && ['news', 'podcast', 'youtube'].includes(source.kind)
  const play = async () => {
    setFailed(false)
    const what = await Promise.resolve(how!()).catch(() => null)
    if (what) usePlayer.getState().play(what)
    else setFailed(true)
  }
  return (
    <li className={`card with-corner relative flex flex-wrap items-center gap-3${current ? ' playing' : ''}`} aria-current={current || undefined}>
      <FavoriteButton track={track} corner />
      <Logo src={track.logo} name={track.title} />
      {track.url.startsWith('https://www.youtube.com/watch') && <YouTubeMark />}
      <span className="min-w-0 flex-1 truncate">{track.title}</span>
      {how && <PlayButton label={`${t('play')} ${track.title}`} name={track.title} url={track.url} onClick={() => void play()} />}
      {book && <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>{t('episodes')}</button>}
      {channel && <ChannelLink id={track.id} name={track.title} />}
      {track.page && source?.library && <LibraryLink source={source} />}
      {track.page && <ArticleLink href={track.url} title={track.title} />}
      {!track.live && !track.page && <DownloadButton track={track} />}
      <ShareButton item={sharedTrack(track)} />
      {(failed || files.isError) && <p role="status" className="w-full text-sm">{t('loadError')}</p>}
      {open && book && files.data && <div className="w-full"><FileList id={track.id} title={track.title} link={track.url} files={files.data} /></div>}
    </li>
  )
}
