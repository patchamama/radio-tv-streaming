import { useState } from 'react'
import { filterSources, type SourceFilter } from '../../shared/catalog/filter'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { Filters } from '../../shared/components/Filters'
import { LiveActions } from '../../shared/components/LiveActions'
import { SourceCard } from '../../shared/components/SourceCard'
import { Status } from '../../shared/components/Status'
import type { SourceKind } from '../../shared/types'

export function LivePage({ kind }: { kind: Extract<SourceKind, 'radio' | 'tv'> }) {
  const catalog = useCatalog()
  const [filter, setFilter] = useState<SourceFilter>({})
  const list = filterSources(catalog.data ?? [], { ...filter, kinds: [kind] })
  return (
    <>
      <Filters value={filter} onChange={setFilter} />
      <Status loading={catalog.isLoading} error={catalog.isError} empty={list.length === 0} />
      <ul className="cards">
        {list.map((s) => (
          <SourceCard key={s.id} source={s}>
            <LiveActions source={s} />
          </SourceCard>
        ))}
      </ul>
    </>
  )
}
