import { sharedTrack } from '../../shared/share/link'
import { ShareButton } from '../../shared/share/ShareButton'
import { formatTime } from '../../shared/format'
import { ArticleLink } from '../../shared/components/ArticleLink'
import { Logo } from '../../shared/components/Logo'
import { PlayButton } from '../../shared/components/PlayButton'
import { YouTubeMark } from '../../shared/components/YouTubeMark'
import { useT } from '../../shared/i18n/prefs'
import { PlayerSlot } from '../../shared/player/PlayerSlot'
import { FavoriteButton } from '../../shared/library/FavoriteButton'
import { alive, useLibrary } from '../../shared/library/store'
import { DownloadButton } from '../../shared/offline/DownloadButton'
import { usePlayer } from '../../shared/player/store'

export function LibraryPage() {
  const t = useT()
  const play = usePlayer((s) => s.play)
  const playingUrl = usePlayer((s) => s.track?.url)
  const { favorites, bookmarks, editBookmark, remove } = useLibrary()
  const favs = alive(favorites)
  const marks = alive(bookmarks)
  return (
    <>
      <h2 className="mb-2 text-lg font-semibold">{t('favorites')}</h2>
      {!favs.length && <p className="opacity-70">{t('empty')}</p>}
      <ul className="cards mb-6">
        {favs.map((f) => (
          <li key={f.id} className={`card with-corner relative flex flex-wrap items-center gap-3${f.track.url === playingUrl ? ' playing' : ''}`} aria-current={f.track.url === playingUrl || undefined}>
            <FavoriteButton track={f.track} corner />
            <Logo src={f.track.logo} name={f.track.title} />
            {f.track.url.startsWith('https://www.youtube.com/watch') && <YouTubeMark />}
            <span className="min-w-0 flex-1 truncate">{f.track.title}</span>
            {f.track.page ? (
              <ArticleLink href={f.track.url} title={f.track.title} />
            ) : (
              <PlayButton label={`${t('play')} ${f.track.title}`} name={f.track.title} url={f.track.url} onClick={() => play(f.track)} />
            )}
            {!f.track.live && !f.track.page && <DownloadButton track={f.track} />}
            <ShareButton item={sharedTrack(f.track)} />
            {f.track.url === playingUrl && <PlayerSlot />}
          </li>
        ))}
      </ul>
      <h2 className="mb-2 text-lg font-semibold">{t('bookmarks')}</h2>
      {!marks.length && <p className="opacity-70">{t('empty')}</p>}
      <ul className="cards">
        {marks.map((b) => (
          <li key={b.id} className="card">
            <p className="truncate font-semibold">{b.track.title}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button className="btn-primary" onClick={() => play(b.track, b.time)}>▶ {formatTime(b.time)}</button>
              <input className="field flex-1" aria-label={t('note')} value={b.note} onChange={(e) => editBookmark(b.id, e.target.value)} />
              <button className="btn" onClick={() => remove('bookmarks', b.id)}>{t('delete')}</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
