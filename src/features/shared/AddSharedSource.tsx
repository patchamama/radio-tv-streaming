import { useState } from 'react'
import { sourceKey } from '../../shared/catalog/source-key'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { useLibrary } from '../../shared/library/store'
import { sectionOfKind } from '../../shared/player/section'
import type { Shared } from '../../shared/share/link'
import type { Source } from '../../shared/types'

/** What a shared link describes as a source: the one it names, or the live station itself. */
function described(item: Shared, edition: Source['edition']): Omit<Source, 'id'> | null {
  const kind = item.kind ?? (item.live ? (item.video ? 'tv' : 'radio') : undefined)
  const url = item.feed ?? (item.live ? item.url : undefined)
  // Video channels refuse to be read from a browser: added here they would stay empty.
  if (!kind || !url || kind === 'youtube') return null
  return {
    name: item.source ?? item.title,
    kind,
    url,
    homepage: (item.live ? item.page : undefined) ?? url,
    logo: item.logo,
    edition: item.edition ?? edition,
    category: item.category ?? 'news',
    cors: true,
    external: kind === 'audiobook',
  }
}

export function AddSharedSource({ item }: { item: Shared }) {
  const t = useT()
  const edition = usePrefs((s) => s.edition)
  const catalog = useCatalog().data
  const addSource = useLibrary((s) => s.addSource)
  const [added, setAdded] = useState(false)
  const source = described(item, edition || 'de')
  if (!source || !catalog) return null
  if (added) {
    return (
      <p className="mt-3">
        <a className="link" href={`#${sectionOfKind(source.kind)}`} onClick={() => usePrefs.setState({ edition: source.edition })}>{t('sourceAdded')}</a>
      </p>
    )
  }
  const id = item.channel ?? item.id
  if (catalog.some((s) => s.id === id || sourceKey(s) === sourceKey(source))) return null
  return (
    <div className="mt-3">
      <p className="text-sm opacity-70">{t('unknownSource')} {new URL(source.url).host}</p>
      <button type="button" className="btn-primary mt-1" aria-label={`${t('addToSources')}: ${source.name}`} onClick={() => { addSource(source); setAdded(true) }}>
        + {t('addToSources')}
      </button>
    </div>
  )
}
