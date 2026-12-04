import { useState } from 'react'
import { filterSources, normalize } from '../../shared/catalog/filter'
import { useSourceFilter } from '../../shared/catalog/useSourceFilter'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { Filters } from '../../shared/components/Filters'
import { ItemCard } from '../../shared/components/ItemCard'
import { OnlyChip } from '../../shared/components/OnlyChip'
import { Status } from '../../shared/components/Status'
import { useFeeds } from '../../shared/feeds/useFeeds'
import { useT } from '../../shared/i18n/prefs'
import { useRandomPick } from '../../shared/random'
import type { Source, SourceKind } from '../../shared/types'

const PAGE = 30

export function FeedPage({ kind }: { kind: Extract<SourceKind, 'news' | 'podcast' | 'youtube'> }) {
  const t = useT()
  const catalog = useCatalog()
  const [filter, setFilter] = useSourceFilter()
  const [only, setOnly] = useState<Source | null>(null)
  const [shown, setShown] = useState(PAGE)
  // The text box searches item titles and summaries, not source names.
  const sources = filterSources(catalog.data ?? [], { ...filter, text: '', kinds: [kind] })
  const shownSources = only ? sources.filter((s) => s.id === only.id) : sources
  const feeds = useFeeds(shownSources)
  useRandomPick(sources, (source) => { setOnly(source); setShown(PAGE) })
  const text = normalize(filter.text?.trim() ?? '')
  const items = feeds.items.filter((i) => !text || normalize(`${i.title} ${i.summary}`).includes(text))
  const byId = new Map(sources.map((s) => [s.id, s]))
  return (
    <>
      <Filters kinds={[kind]} value={filter} onChange={(f) => { setFilter(f); setOnly(null); setShown(PAGE) }} />
      {only && <OnlyChip name={only.name} onClear={() => setOnly(null)} />}
      <Status loading={catalog.isLoading || feeds.loading} error={catalog.isError} empty={!feeds.loading && items.length === 0} />
      <ul className="cards">
        {items.slice(0, shown).map((i) => (
          <ItemCard key={i.id} channel={kind === 'podcast' ? 'open' : undefined} item={i} sourceName={byId.get(i.sourceId)?.name ?? i.sourceId} logo={byId.get(i.sourceId)?.logo} />
        ))}
      </ul>
      {items.length > shown && <button className="btn mt-4" onClick={() => setShown(shown + PAGE)}>{t('more')}</button>}
    </>
  )
}
