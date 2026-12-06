import { useState } from 'react'
import { available } from '../../shared/catalog/available'
import { useArranged } from '../../shared/catalog/order'
import { ReorderButton } from '../../shared/components/ReorderButton'
import { filterSources } from '../../shared/catalog/filter'
import { isLive, sourceTrack } from '../../shared/catalog/source-track'
import { useSourceFilter } from '../../shared/catalog/useSourceFilter'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { Chips } from '../../shared/components/Chips'
import { Filters } from '../../shared/components/Filters'
import { Icon } from '../../shared/components/Icon'
import { LiveActions } from '../../shared/components/LiveActions'
import { OnlyChip } from '../../shared/components/OnlyChip'
import { SourceCard } from '../../shared/components/SourceCard'
import { Status } from '../../shared/components/Status'
import { useFeeds } from '../../shared/feeds/useFeeds'
import { useT } from '../../shared/i18n/prefs'
import { usePlayer } from '../../shared/player/store'
import { useRandomPick } from '../../shared/random'
import type { FeedItem, Source, SourceKind } from '../../shared/types'

const KINDS: SourceKind[] = ['radio', 'tv', 'news', 'podcast', 'youtube', 'audiobook']
const section = (kind: SourceKind) => (kind === 'audiobook' ? 'audiobooks' : kind)

/** Every source of the catalog in one place. */
export function AllPage() {
  const t = useT()
  const catalog = useCatalog()
  const [kind, setKind] = useState<SourceKind | ''>('')
  const [filter, setFilter] = useSourceFilter()
  const [only, setOnly] = useState<Source | null>(null)
  const play = usePlayer((s) => s.play)
  const { list: arranged, mover } = useArranged(filterSources(catalog.data ?? [], { ...filter, kinds: kind ? [kind] : undefined }))
  const matching = arranged
  const list = only ? matching.filter((s) => s.id === only.id) : matching
  const present = available(catalog.data ?? [], { edition: filter.edition }).kinds
  useRandomPick(matching, (source) => {
    setOnly(source)
    if (isLive(source)) play(sourceTrack(source))
  })
  const feeds = useFeeds(list.filter((s) => s.kind === 'news' || s.kind === 'podcast' || s.kind === 'youtube'))
  // Items arrive newest first.
  const latest = new Map<string, FeedItem>()
  for (const item of feeds.items) if (!latest.has(item.sourceId)) latest.set(item.sourceId, item)
  return (
    <>
      <Filters kinds={kind ? [kind] : undefined} value={filter} onChange={(f) => { setFilter(f); setOnly(null) }} activeBefore={kind ? t(`nav.${section(kind)}`) : undefined}
        before={
          <Chips label={t('kind')} value={kind} onChange={(v) => { setKind(v as SourceKind | ''); setOnly(null) }}
            options={[
              { value: '', text: t('allTypes'), icon: <Icon name="all" size={18} />, always: true },
              ...KINDS.filter((k) => k === kind || present.has(k)).map((k) => ({ value: k, text: t(`nav.${section(k)}`), icon: <Icon name={section(k)} size={18} /> })),
            ]} />
        } />
      {only && <OnlyChip name={only.name} onClear={() => setOnly(null)} />}
      {list.length > 1 && <ReorderButton />}
      <Status loading={catalog.isLoading} error={catalog.isError} empty={list.length === 0} />
      <ul className="cards">
        {list.map((s) => (
          <SourceCard key={s.id} source={s} latest={latest.get(s.id)} move={mover(s.id)}>
            {(s.kind === 'radio' || s.kind === 'tv') && <LiveActions source={s} />}
            {(s.kind === 'news' || s.kind === 'podcast' || s.kind === 'youtube') && (
              <a className="icon-action" href={`#${s.kind}`} aria-label={`${t(`nav.${s.kind}`)}: ${s.name}`} title={t(`nav.${s.kind}`)}>
                <Icon name={s.kind} />
              </a>
            )}
          </SourceCard>
        ))}
      </ul>
    </>
  )
}
