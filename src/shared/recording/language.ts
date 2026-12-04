import { dataUrl, fetchJson } from '../catalog/useCatalog'
import { mergeCatalog } from '../catalog/merge-catalog'
import { useSubscriptions } from '../catalog/subscriptions'
import { usePrefs } from '../i18n/prefs'
import { useLibrary } from '../library/store'
import type { Source, Track } from '../types'

/** The language spoken is that of the source of the track, or else of the sources being shown. */
export async function spokenLanguage(track: Track) {
  const published = await fetchJson<Source[]>(dataUrl('sources.json')).catch(() => [])
  const source = mergeCatalog(Array.isArray(published) ? published : [], useLibrary.getState().sources, useSubscriptions.getState().repos).find((s) => s.id === track.channel || s.id === track.id || s.url === track.url)
  return (source?.edition ?? usePrefs.getState().edition).split('-')[0] || 'de'
}
