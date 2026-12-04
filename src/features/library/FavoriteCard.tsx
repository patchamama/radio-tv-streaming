import { useState } from 'react'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { ArticleLink } from '../../shared/components/ArticleLink'
import { ChannelLink } from '../../shared/components/ChannelLink'
import { FrameVideo } from '../../shared/components/FrameVideo'
import { LibraryLink } from '../../shared/components/LibraryLink'
import { Logo } from '../../shared/components/Logo'
import { PlayButton } from '../../shared/components/PlayButton'
import { YouTubeMark } from '../../shared/components/YouTubeMark'
import { useHistory } from '../../shared/history/store'
import { useT } from '../../shared/i18n/prefs'
import { FavoriteButton } from '../../shared/library/FavoriteButton'
import type { Favorite } from '../../shared/library/store'
import { DownloadButton } from '../../shared/offline/DownloadButton'
import { PlayerSlot } from '../../shared/player/PlayerSlot'
import { usePlayer } from '../../shared/player/store'
import { sharedTrack } from '../../shared/share/link'
import { ShareButton } from '../../shared/share/ShareButton'
import { embedOf } from './embed'

export function FavoriteCard({ favorite }: { favorite: Favorite }) {
  const t = useT()
  const { track } = favorite
  const current = usePlayer((s) => s.track?.url === track.url)
  const [open, setOpen] = useState(false)
  const embed = embedOf(track)
  // A channel saved as favourite is explored here, not only on its own site.
  const source = useCatalog().data?.find((s) => s.id === track.id)
  const channel = track.page && source && ['news', 'podcast', 'youtube'].includes(source.kind)
  const openEmbed = () => {
    usePlayer.getState().stop()
    useHistory.getState().see({ track, embed })
    setOpen(true)
  }
  return (
    <li className={`card with-corner relative flex flex-wrap items-center gap-3${current ? ' playing' : ''}`} aria-current={current || undefined}>
      <FavoriteButton track={track} corner />
      {open && embed && (
        <div className="w-full">
          <FrameVideo src={embed} title={track.title} onClose={() => setOpen(false)} />
        </div>
      )}
      <Logo src={track.logo} name={track.title} />
      {track.url.startsWith('https://www.youtube.com/watch') && <YouTubeMark />}
      <span className="min-w-0 flex-1 truncate">{track.title}</span>
      {!track.page && <PlayButton label={`${t('play')} ${track.title}`} name={track.title} url={track.url} onClick={() => usePlayer.getState().play(track)} />}
      {embed && !open && <PlayButton label={`${t('play')} ${track.title}`} onClick={openEmbed} />}
      {channel && <ChannelLink id={track.id} name={track.title} />}
      {track.page && source?.library && <LibraryLink source={source} />}
      {track.page && <ArticleLink href={track.url} title={track.title} />}
      {!track.live && !track.page && <DownloadButton track={track} />}
      <ShareButton item={sharedTrack(track)} />
      {current && <PlayerSlot />}
    </li>
  )
}
