import { useQuery } from '@tanstack/react-query'
import { useState, useSyncExternalStore } from 'react'
import { dataUrl, useCatalog } from '../../shared/catalog/useCatalog'
import { ItemCard } from '../../shared/components/ItemCard'
import { Logo } from '../../shared/components/Logo'
import { Status } from '../../shared/components/Status'
import { parseFeed } from '../../shared/feeds/parse'
import { useFeeds } from '../../shared/feeds/useFeeds'
import { useT } from '../../shared/i18n/prefs'
import type { FeedItem, Source } from '../../shared/types'

const PAGE = 30
const MOST = 500

const onHash = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

/** The published full list; without it, the feed itself where its server allows reading it. */
async function everything(source: Source): Promise<FeedItem[]> {
  const published = await fetch(dataUrl(`channels/${encodeURIComponent(source.id)}.json`)).catch(() => null)
  // A development server answers unknown addresses with the app itself, so the content is checked too.
  const list = published?.ok ? ((await published.json().catch(() => null)) as { items?: FeedItem[] } | null) : null
  if (list?.items) return list.items
  if (!source.cors) throw new Error('No full list for this channel')
  const res = await fetch(source.url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return parseFeed(await res.text(), source.id, MOST)
}

export function ChannelPage() {
  const t = useT()
  const id = useSyncExternalStore(onHash, () => decodeURIComponent(window.location.hash.split('/')[1] ?? ''))
  const catalog = useCatalog()
  const source = catalog.data?.find((s) => s.id === id)
  if (!source) return <Status loading={catalog.isLoading} error={catalog.isError} empty />
  return <Channel key={source.id} source={source} t={t} />
}

function Channel({ source, t }: { source: Source; t: ReturnType<typeof useT> }) {
  const [shown, setShown] = useState(PAGE)
  const full = useQuery({ queryKey: ['channel', source.id, source.url], queryFn: () => everything(source), retry: false })
  // If neither can be read, the latest entries are still better than nothing.
  const latest = useFeeds(full.isError ? [source] : [])
  const items = full.data ?? latest.items
  const loading = full.isLoading || (full.isError && latest.loading)
  return (
    <>
      <div className="mb-3 flex items-center gap-3">
        <a className="btn shrink-0" href={`#${source.kind}`}>← {t(`nav.${source.kind}` as 'nav.podcast')}</a>
        <Logo src={source.logo} name={source.name} />
        <h2 className="min-w-0 text-lg font-semibold">{source.name}{!loading && ` (${items.length})`}</h2>
      </div>
      <Status loading={loading} error={false} empty={!loading && items.length === 0} />
      <ul className="cards">
        {items.slice(0, shown).map((i) => <ItemCard key={i.id} channel="here" item={i} sourceName={source.name} logo={source.logo} />)}
      </ul>
      {items.length > shown && <button className="btn mt-4" onClick={() => setShown(shown + PAGE)}>{t('more')}</button>}
    </>
  )
}
