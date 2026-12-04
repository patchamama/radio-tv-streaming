import { formatTime } from '../../shared/format'
import { useT } from '../../shared/i18n/prefs'
import { alive, useLibrary } from '../../shared/library/store'
import { usePlayer } from '../../shared/player/store'
import { FavoriteCard } from './FavoriteCard'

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
      <ul className="cards mb-6">
        {favs.map((f) => <FavoriteCard key={f.id} favorite={f} />)}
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
