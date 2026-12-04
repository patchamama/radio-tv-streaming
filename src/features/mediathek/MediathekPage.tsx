import { useQuery } from '@tanstack/react-query'
import { useState, useSyncExternalStore } from 'react'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { Chips } from '../../shared/components/Chips'
import { Icon } from '../../shared/components/Icon'
import { ItemCard } from '../../shared/components/ItemCard'
import { Logo } from '../../shared/components/Logo'
import { Status } from '../../shared/components/Status'
import { useFeeds } from '../../shared/feeds/useFeeds'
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
  return (
    <>
      <div className="mb-3 flex items-center gap-3">
        <a className="btn" href="#tv">← {t('nav.tv')}</a>
        {source && <Logo src={source.logo} name={source.name} />}
        <h2 className="text-lg font-semibold">{t('mediathek')}{source && `: ${source.name}`}</h2>
      </div>
      {!source && <Status loading={catalog.isLoading} error={catalog.isError} empty />}
      {source && (source.library!.type === 'feed' ? <FromFeed key={source.id} id={source.library!.key} /> : <Programs key={source.id} source={source} />)}
    </>
  )
}

function Programs({ source }: { source: Source }) {
  const t = useT()
  const [chosen, setChosen] = useState('')
  const [shown, setShown] = useState(PAGE)
  const sections = useQuery({ queryKey: ['library', source.library], queryFn: () => listSections(source.library!) })
  const section = sections.data?.find((s) => s.id === chosen) ?? sections.data?.[0]
  const programs = useQuery({ queryKey: ['programs', source.id, section?.id], queryFn: () => section!.load(), enabled: !!section })
  return (
    <>
      {sections.data && section && (
        <div className="mb-3">
          <Chips label={t('sections')} value={section.id} onChange={(v) => { setChosen(v); setShown(PAGE) }}
            options={sections.data.map((s) => ({ value: s.id, text: s.title, icon: <Icon name="mediathek" size={18} />, always: true }))} />
        </div>
      )}
      <Status loading={sections.isLoading || programs.isLoading} error={sections.isError || programs.isError} empty={sections.data?.length === 0 || programs.data?.length === 0} />
      <ul className="cards">
        {programs.data?.slice(0, shown).map((p) => <ProgramCard key={p.id} program={p} source={source} />)}
      </ul>
      {(programs.data?.length ?? 0) > shown && <button className="btn mt-4" onClick={() => setShown(shown + PAGE)}>{t('more')}</button>}
    </>
  )
}

/** Libraries published as a video channel, whose entries already come with picture and description. */
function FromFeed({ id }: { id: string }) {
  const catalog = useCatalog()
  const channel = catalog.data?.find((s) => s.id === id)
  const feeds = useFeeds(channel ? [channel] : [])
  return (
    <>
      <Status loading={catalog.isLoading || feeds.loading} error={false} empty={!feeds.loading && feeds.items.length === 0} />
      <ul className="cards">
        {feeds.items.map((i) => <ItemCard key={i.id} item={i} sourceName={channel!.name} logo={channel!.logo} />)}
      </ul>
    </>
  )
}
