import { useState } from 'react'
import { filterSources, type SourceFilter } from '../../shared/catalog/filter'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { Filters } from '../../shared/components/Filters'
import { SourceCard } from '../../shared/components/SourceCard'
import { Status } from '../../shared/components/Status'
import { useT } from '../../shared/i18n/prefs'
import { FavoriteButton } from '../../shared/library/FavoriteButton'
import { usePlayer } from '../../shared/player/store'
import type { SourceKind } from '../../shared/types'

export function LivePage({ kind }: { kind: Extract<SourceKind, 'radio' | 'tv'> }) {
  const t = useT()
  const catalog = useCatalog()
  const play = usePlayer((s) => s.play)
  const [filter, setFilter] = useState<SourceFilter>({})
  const list = filterSources(catalog.data ?? [], { ...filter, kinds: [kind] })
  return (
    <>
      <Filters value={filter} onChange={setFilter} />
      <Status loading={catalog.isLoading} error={catalog.isError} empty={list.length === 0} />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => (
          <SourceCard key={s.id} source={s}>
            <button
              className="btn-primary"
              aria-label={`${t(kind === 'tv' ? 'watch' : 'listen')} ${s.name}`}
              onClick={() => play({ id: s.id, title: s.name, url: s.url, live: true, video: kind === 'tv' })}
            >
              ▶ {t('live')}
            </button>
            <FavoriteButton track={{ id: s.id, title: s.name, url: s.url, live: true, video: kind === 'tv' }} />
          </SourceCard>
        ))}
      </ul>
    </>
  )
}
