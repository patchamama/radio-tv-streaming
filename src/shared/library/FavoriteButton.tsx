import { useT } from '../i18n/prefs'
import type { Track } from '../types'
import { useLibrary } from './store'

/** `corner` pins the button to the top right of its card, which must be `relative`. */
export function FavoriteButton({ track, corner }: { track: Track; corner?: boolean }) {
  const t = useT()
  const record = useLibrary((s) => s.favorites[track.id])
  const toggle = useLibrary((s) => s.toggleFavorite)
  const on = !!record && !record.deleted
  return (
    <button type="button" className={corner ? 'fav-corner' : 'btn'} aria-pressed={on} aria-label={`${t('favorite')}: ${track.title}`} title={t('favorite')} onClick={() => toggle(track)}>
      {on ? '★' : '☆'}
    </button>
  )
}
