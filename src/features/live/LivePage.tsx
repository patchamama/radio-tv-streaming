import { MyMusicCard } from './MyMusicCard'
import { filterSources } from '../../shared/catalog/filter'
import { isLive, sourceTrack } from '../../shared/catalog/source-track'
import { useSourceFilter } from '../../shared/catalog/useSourceFilter'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { Filters } from '../../shared/components/Filters'
import { LiveActions } from '../../shared/components/LiveActions'
import { useArranged } from '../../shared/catalog/order'
import { ReorderButton } from '../../shared/components/ReorderButton'
import { SourceCard } from '../../shared/components/SourceCard'
import { Status } from '../../shared/components/Status'
import { usePlayer } from '../../shared/player/store'
import { useRandomPick } from '../../shared/random'
import type { SourceKind } from '../../shared/types'

export function LivePage({ kind }: { kind: Extract<SourceKind, 'radio' | 'tv'> }) {
  const catalog = useCatalog()
  const [filter, setFilter] = useSourceFilter()
  const play = usePlayer((s) => s.play)
  const { list, mover } = useArranged(filterSources(catalog.data ?? [], { ...filter, kinds: [kind] }))
  useRandomPick(list.filter(isLive), (source) => play(sourceTrack(source)))
  return (
    <>
      <Filters kinds={[kind]} value={filter} onChange={setFilter} />
      {list.length > 1 && <ReorderButton />}
      <Status loading={catalog.isLoading} error={catalog.isError} empty={list.length === 0} />
      <ul className="cards">
        {list.map((s) => (
          <SourceCard key={s.id} source={s} move={mover(s.id)}>
            <LiveActions source={s} />
          </SourceCard>
        ))}
      </ul>
      {kind === 'radio' && (!filter.category || filter.category === 'music') && <MyMusicCard />}
    </>
  )
}
