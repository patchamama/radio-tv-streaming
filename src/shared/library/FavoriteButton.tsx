import { useT } from '../i18n/prefs'
import type { Track } from '../types'
import { useLibrary } from './store'

export function FavoriteButton({ track }: { track: Track }) {
  const t = useT()
  const record = useLibrary((s) => s.favorites[track.id])
  const toggle = useLibrary((s) => s.toggleFavorite)
  const on = !!record && !record.deleted
  return (
    <button className="btn" aria-pressed={on} aria-label={`${t('favorite')}: ${track.title}`} title={t('favorite')} onClick={() => toggle(track)}>
      {on ? '★' : '☆'}
    </button>
  )
}
