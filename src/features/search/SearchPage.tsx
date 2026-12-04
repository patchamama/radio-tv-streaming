import { LoadMore } from '../../shared/components/LoadMore'
import { useQueries } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { filterSources, normalize } from '../../shared/catalog/filter'
import { isLive } from '../../shared/catalog/source-track'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { ItemCard } from '../../shared/components/ItemCard'
import { PlayButton } from '../../shared/components/PlayButton'
import { Icon } from '../../shared/components/Icon'
import { SourceCard } from '../../shared/components/SourceCard'
import { Status } from '../../shared/components/Status'
import { useFeeds } from '../../shared/feeds/useFeeds'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { usePlayer } from '../../shared/player/store'
import { useSecrets } from '../../shared/secrets'
import { EDITIONS, type Edition } from '../../shared/types'
import { cachePut } from '../../shared/cache/db'
import { ALL, PRIVATE, searchJobs } from './jobs'
import { providers, type ProviderId, type Result } from './providers'
import { ResultCard } from '../../shared/components/ResultCard'

export function SearchPage() {
  const t = useT()
  const accounts = useSecrets((s) => s.accounts)
  const [text, setText] = useState('')
  const [edition, setEdition] = useState<Edition>(() => usePrefs.getState().edition || 'de')
  const [selected, setSelected] = useState<ProviderId[]>(ALL)
  const [query, setQuery] = useState('')
  const jobs = searchJobs(accounts ?? []).filter((j) => selected.includes(j.provider))
  const results = useQueries({
    queries: jobs.map(({ provider, account }) => ({
      // Only the account id goes into the query key, never its credentials.
      queryKey: ['search', provider, account?.id ?? '', query, edition],
      queryFn: async () => {
        const found = await providers[provider](query, edition, account)
        if (provider !== 'cache') await cachePut(found).catch(() => {})
        return found
      },
      enabled: !!query,
      gcTime: provider === 'cache' ? 0 : undefined,
    })),
  })
  const usable = (id: ProviderId) => !(PRIVATE as string[]).includes(id) || !!accounts?.some((a) => a.platform === id)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setQuery(text.trim())
  }
  return (
    <>
      <form onSubmit={submit} className="mb-4 flex flex-wrap items-center gap-3">
        <input className="field min-w-64 flex-1" type="search" aria-label={t('searchHint')} placeholder={t('searchHint')} value={text} onChange={(e) => setText(e.target.value)} />
        <label className="text-sm">
          {t('edition')}{' '}
          <select className="field" value={edition} onChange={(e) => setEdition(e.target.value as Edition)}>
            {EDITIONS.map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <button className="btn-primary flex items-center" aria-label={t('search')} title={t('search')}><Icon name="search" /></button>
        <fieldset className="flex w-full flex-wrap gap-3 text-sm">
          {ALL.map((id) => (
            <label key={id}>
              <input type="checkbox" checked={selected.includes(id) && usable(id)} disabled={!usable(id)}
                onChange={(e) => setSelected(e.target.checked ? [...selected, id] : selected.filter((x) => x !== id))} />{' '}
              {t(`provider.${id}`)}
            </label>
          ))}
        </fieldset>
        <p className="w-full text-xs opacity-70">{t('searchNote')}</p>
        {text.trim() && (
          <p className="w-full text-sm">
            {t('searchElsewhere')}{' '}
            <a className="link" target="_blank" rel="noreferrer" href={`https://www.ivoox.com/${encodeURIComponent(text.trim().replace(/\s+/g, '-'))}_sw_1_1.html`}>iVoox</a>
            {' · '}
            <a className="link" target="_blank" rel="noreferrer" href={`https://www.audible.de/search?keywords=${encodeURIComponent(text.trim())}`}>Audible</a>
            {' · '}
            <a className="link" target="_blank" rel="noreferrer" href={`https://open.spotify.com/search/${encodeURIComponent(text.trim())}/podcastAndEpisodes`}>Spotify</a>
          </p>
        )}
      </form>
      {query && <LocalResults key={`${query}:${edition}`} query={query} edition={edition} />}
      {query && jobs.map(({ provider, account }, i) => (
        <Section key={`${provider}:${account?.id ?? ''}`} title={[t(`provider.${provider}`), account?.label].filter(Boolean).join(' — ')}
          loading={results[i].isLoading} error={results[i].isError} results={results[i].data} />
      ))}
    </>
  )
}

function Section({ title, loading, error, results }: { title: string; loading: boolean; error: boolean; results?: Result[] }) {
  return (
    <section className="mb-6">
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      <Status loading={loading} error={error} empty={results?.length === 0} />
      <ul className="cards">
        {results?.map((r) => <ResultCard key={r.id} result={r} />)}
      </ul>
    </section>
  )
}

function LocalResults({ query, edition }: { query: string; edition: Edition }) {
  const t = useT()
  const catalog = useCatalog()
  const play = usePlayer((s) => s.play)
  const inEdition = filterSources(catalog.data ?? [], { edition })
  const feeds = useFeeds(inEdition.filter((s) => ['news', 'podcast', 'youtube'].includes(s.kind) && !s.external))
  const needle = normalize(query)
  const sources = inEdition.filter((s) => normalize(s.name).includes(needle))
  const [shown, setShown] = useState(30)
  const matching = feeds.items.filter((i) => normalize(`${i.title} ${i.summary}`).includes(needle))
  const items = matching.slice(0, shown)
  if (!sources.length && !items.length) return null
  return (
    <section className="mb-6">
      <h2 className="mb-2 text-lg font-semibold">{t('provider.local')}</h2>
      <ul className="cards">
        {sources.map((s) => (
          <SourceCard key={s.id} source={s}>
            {isLive(s) && <PlayButton label={`${t('play')} ${s.name}`} name={s.name} url={s.url} onClick={() => play({ id: s.id, title: s.name, url: s.url, live: true, video: s.kind === 'tv' })} />}
          </SourceCard>
        ))}
        {items.map((i) => <ItemCard key={i.id} channel={inEdition.find((s) => s.id === i.sourceId)?.kind === 'podcast' ? 'open' : undefined} item={i} sourceName={inEdition.find((s) => s.id === i.sourceId)?.name ?? i.sourceId} />)}
      </ul>
      {matching.length > shown && <LoadMore onMore={() => setShown(shown + 30)} />}
    </section>
  )
}
