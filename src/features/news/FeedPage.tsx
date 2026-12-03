import { useState } from 'react'
import { filterSources, normalize, type SourceFilter } from '../../shared/catalog/filter'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { Filters } from '../../shared/components/Filters'
import { ItemCard } from '../../shared/components/ItemCard'
import { Status } from '../../shared/components/Status'
import { useFeeds } from '../../shared/feeds/useFeeds'
import { useT } from '../../shared/i18n/prefs'
import type { SourceKind } from '../../shared/types'

const PAGE = 30

export function FeedPage({ kind }: { kind: Extract<SourceKind, 'news' | 'podcast' | 'youtube'> }) {
  const t = useT()
  const catalog = useCatalog()
  const [filter, setFilter] = useState<SourceFilter>({ edition: 'de' })
  const [shown, setShown] = useState(PAGE)
  // The text box searches item titles and summaries, not source names.
  const sources = filterSources(catalog.data ?? [], { ...filter, text: '', kinds: [kind] })
  const feeds = useFeeds(sources)
  const text = normalize(filter.text?.trim() ?? '')
  const items = feeds.items.filter((i) => !text || normalize(`${i.title} ${i.summary}`).includes(text))
  const byId = new Map(sources.map((s) => [s.id, s]))
  return (
    <>
      <Filters value={filter} onChange={(f) => { setFilter(f); setShown(PAGE) }} />
      <Status loading={catalog.isLoading || feeds.loading} error={catalog.isError} empty={!feeds.loading && items.length === 0} />
      <ul className="cards">
        {items.slice(0, shown).map((i) => (
          <ItemCard key={i.id} item={i} sourceName={byId.get(i.sourceId)?.name ?? i.sourceId} logo={byId.get(i.sourceId)?.logo} />
        ))}
      </ul>
      {items.length > shown && <button className="btn mt-4" onClick={() => setShown(shown + PAGE)}>{t('more')}</button>}
    </>
  )
}
