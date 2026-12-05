import { useHidden } from '../../shared/catalog/hidden'
import { HideButton } from '../../shared/catalog/HideButton'
import { LoadMore } from '../../shared/components/LoadMore'
import { useQuery } from '@tanstack/react-query'
import { useState, useSyncExternalStore, useEffect } from 'react'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { ItemCard } from '../../shared/components/ItemCard'
import { Logo } from '../../shared/components/Logo'
import { Status } from '../../shared/components/Status'
import { channelEntries } from '../../shared/feeds/channel'
import { useFeeds } from '../../shared/feeds/useFeeds'
import { useT } from '../../shared/i18n/prefs'
import type { Source } from '../../shared/types'

const PAGE = 30

const onHash = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

export function ChannelPage() {
  const t = useT()
  const id = useSyncExternalStore(onHash, () => decodeURIComponent(window.location.hash.split('/')[1] ?? ''))
  const catalog = useCatalog()
  const source = catalog.data?.find((s) => s.id === id)
  const hidden = useHidden((s) => !!s.channels[id])
  // Hidden while open: back to the section it came from.
  useEffect(() => {
    const kind = catalog.all?.find((s) => s.id === id)?.kind
    if (hidden && kind) window.location.hash = kind === 'audiobook' ? 'audiobooks' : kind
  }, [hidden, catalog.all, id])
  if (!source) return <Status loading={catalog.isLoading} error={catalog.isError} empty />
  return <Channel key={source.id} source={source} t={t} />
}

function Channel({ source, t }: { source: Source; t: ReturnType<typeof useT> }) {
  const [shown, setShown] = useState(PAGE)
  const full = useQuery({ queryKey: ['channel', source.id, source.url], queryFn: () => channelEntries(source), retry: false })
  // If neither can be read, the latest entries are still better than nothing.
  const latest = useFeeds(full.isError ? [source] : [])
  const items = full.data ?? latest.items
  const loading = full.isLoading || (full.isError && latest.loading)
  return (
    <>
      <div className="mb-3 flex items-center gap-3">
        <a className="btn shrink-0" href={`#${source.kind}`}>← {t(`nav.${source.kind}` as 'nav.podcast')}</a>
        <Logo src={source.logo} name={source.name} />
        <h2 className="min-w-0 flex-1 text-lg font-semibold">{source.name}{!loading && ` (${items.length})`}</h2>
        <HideButton source={source} />
      </div>
      <Status loading={loading} error={false} empty={!loading && items.length === 0} />
      <ul className="cards">
        {items.slice(0, shown).map((i) => <ItemCard key={i.id} channel="here" item={i} sourceName={source.name} logo={source.logo} />)}
      </ul>
      {items.length > shown && <LoadMore onMore={() => setShown(shown + PAGE)} />}
    </>
  )
}
