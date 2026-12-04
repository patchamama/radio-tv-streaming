import { LoadMore } from '../../shared/components/LoadMore'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { Chips } from '../../shared/components/Chips'
import { Icon } from '../../shared/components/Icon'
import { ItemCard } from '../../shared/components/ItemCard'
import { Logo } from '../../shared/components/Logo'
import { Status } from '../../shared/components/Status'
import { useFeeds } from '../../shared/feeds/useFeeds'
import { formatTime } from '../../shared/format'
import { useT } from '../../shared/i18n/prefs'
import type { Source } from '../../shared/types'
import { ProgramCard } from './ProgramCard'
import { listSections } from './providers'

const PAGE = 12

const onHash = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

/** What a television channel offers on demand. */
export function MediathekPage() {
  const t = useT()
  const id = useSyncExternalStore(onHash, () => window.location.hash.split('/')[1] ?? '')
  const catalog = useCatalog()
  const source = catalog.data?.find((s) => s.id === id && s.library)
  const back = source?.kind === 'audiobook' ? 'audiobooks' : 'tv'
  // The title of every library ends with how many entries it found.
  const title = (count?: number) => (
    <div className="mb-3 flex items-center gap-3">
      <a className="btn shrink-0" href={`#${back}`}>← {t(`nav.${back}`)}</a>
      {source && <Logo src={source.logo} name={source.name} />}
      <h2 className="min-w-0 text-lg font-semibold">{t('mediathek')}{source && `: ${source.name}`}{count !== undefined && ` (${count})`}</h2>
    </div>
  )
  if (!source) {
    return (
      <>
        {title()}
        <Status loading={catalog.isLoading} error={catalog.isError} empty />
      </>
    )
  }
  const { type, key } = source.library!
  if (type === 'list') return <FromList key={source.id} source={source} title={title} />
  if (type === 'feed') return <FromFeed key={source.id} id={key} title={title} />
  return <Programs key={source.id} source={source} title={title} />
}

type Title = (count?: number) => ReactNode

function FromList({ source, title }: { source: Source; title: Title }) {
  const items = source.items ?? []
  return (
    <>
      {title(items.length)}
      <Status loading={false} error={false} empty={items.length === 0} />
      <ul className="cards">
        {items.map((i) => (
          <ItemCard key={i.videoId} sourceName={source.name} logo={source.logo} item={{
            id: `yt:${i.videoId}`, sourceId: source.id, title: i.title, summary: '', videoId: i.videoId,
            link: `https://www.youtube.com/watch?v=${i.videoId}`, image: `https://i.ytimg.com/vi/${i.videoId}/hqdefault.jpg`,
            duration: i.duration ? formatTime(i.duration) : undefined,
            chapters: i.chapters,
          }} />
        ))}
      </ul>
    </>
  )
}

function Programs({ source, title }: { source: Source; title: Title }) {
  const t = useT()
  const [chosen, setChosen] = useState('')
  const [shown, setShown] = useState(PAGE)
  const sections = useQuery({ queryKey: ['library', source.library], queryFn: () => listSections(source.library!) })
  const section = sections.data?.find((s) => s.id === chosen) ?? sections.data?.[0]
  const programs = useQuery({ queryKey: ['programs', source.id, section?.id], queryFn: () => section!.load(), enabled: !!section })
  const counts = useQueryClient()
  const count = (id: string, known?: number) => counts.getQueryData<unknown[]>(['programs', source.id, id])?.length ?? known
  return (
    <>
      {title(programs.data?.length)}
      {sections.data && section && (
        <div className="mb-3">
          <Chips label={t('sections')} value={section.id} onChange={(v) => { setChosen(v); setShown(PAGE) }}
            options={sections.data.map((s) => ({ value: s.id, text: count(s.id, s.count) === undefined ? s.title : `${s.title} (${count(s.id, s.count)})`, icon: <Icon name="mediathek" size={18} />, always: true }))} />
        </div>
      )}
      <Status loading={sections.isLoading || programs.isLoading} error={sections.isError || programs.isError} empty={sections.data?.length === 0 || programs.data?.length === 0} />
      <ul className="cards">
        {programs.data?.slice(0, shown).map((p) => <ProgramCard key={p.id} program={p} source={source} />)}
      </ul>
      {(programs.data?.length ?? 0) > shown && <LoadMore onMore={() => setShown(shown + PAGE)} />}
    </>
  )
}

/** Libraries published as a video channel, whose entries already come with picture and description. */
function FromFeed({ id, title }: { id: string; title: Title }) {
  const catalog = useCatalog()
  const channel = catalog.data?.find((s) => s.id === id)
  const feeds = useFeeds(channel ? [channel] : [])
  return (
    <>
      {title(feeds.loading ? undefined : feeds.items.length)}
      <Status loading={catalog.isLoading || feeds.loading} error={false} empty={!feeds.loading && feeds.items.length === 0} />
      <ul className="cards">
        {feeds.items.map((i) => <ItemCard key={i.id} item={i} sourceName={channel!.name} logo={channel!.logo} />)}
      </ul>
    </>
  )
}
