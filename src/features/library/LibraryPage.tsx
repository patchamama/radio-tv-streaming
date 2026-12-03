import { formatTime } from '../../shared/format'
import { useT } from '../../shared/i18n/prefs'
import { FavoriteButton } from '../../shared/library/FavoriteButton'
import { alive, useLibrary } from '../../shared/library/store'
import { DownloadButton } from '../../shared/offline/DownloadButton'
import { usePlayer } from '../../shared/player/store'

export function LibraryPage() {
  const t = useT()
  const play = usePlayer((s) => s.play)
  const { favorites, bookmarks, editBookmark, remove } = useLibrary()
  const favs = alive(favorites)
  const marks = alive(bookmarks)
  return (
    <>
      <h2 className="mb-2 text-lg font-semibold">{t('favorites')}</h2>
      {!favs.length && <p className="opacity-70">{t('empty')}</p>}
      <ul className="mb-6 grid gap-3 md:grid-cols-2">
        {favs.map((f) => (
          <li key={f.id} className="card flex flex-wrap items-center gap-3">
            <button className="btn-primary" aria-label={`${t('play')} ${f.track.title}`} onClick={() => play(f.track)}>▶</button>
            <span className="min-w-0 flex-1 truncate">{f.track.title}</span>
            {!f.track.live && <DownloadButton track={f.track} />}
            <FavoriteButton track={f.track} />
          </li>
        ))}
      </ul>
      <h2 className="mb-2 text-lg font-semibold">{t('bookmarks')}</h2>
      {!marks.length && <p className="opacity-70">{t('empty')}</p>}
      <ul className="grid gap-3 md:grid-cols-2">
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
