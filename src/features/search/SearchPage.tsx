import { useQueries } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { filterSources, normalize } from '../../shared/catalog/filter'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { ItemCard } from '../../shared/components/ItemCard'
import { SourceCard } from '../../shared/components/SourceCard'
import { Status } from '../../shared/components/Status'
import { useFeeds } from '../../shared/feeds/useFeeds'
import { useT } from '../../shared/i18n/prefs'
import { usePlayer } from '../../shared/player/store'
import { useSecrets } from '../../shared/secrets'
import { EDITIONS, type Edition, type Source } from '../../shared/types'
import { providers, type ProviderId } from './providers'
import { ResultCard } from './ResultCard'

const IDS = Object.keys(providers) as ProviderId[]

export function SearchPage() {
  const t = useT()
  const key = useSecrets((s) => s.secrets?.youtubeKey)
  const [text, setText] = useState('')
  const [edition, setEdition] = useState<Edition>('de')
  const [selected, setSelected] = useState<ProviderId[]>(IDS)
  const [query, setQuery] = useState('')
  const active = selected.filter((id) => id !== 'youtube' || key)
  const results = useQueries({
    queries: active.map((id) => ({
      // The API key stays out of the query key on purpose.
      queryKey: ['search', id, query, edition],
      queryFn: () => providers[id](query, edition, key),
      enabled: !!query,
    })),
  })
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
        <button className="btn-primary">{t('search')}</button>
        <fieldset className="flex w-full flex-wrap gap-3 text-sm">
          {IDS.map((id) => (
            <label key={id}>
              <input type="checkbox" checked={selected.includes(id)} disabled={id === 'youtube' && !key}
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
            <a className="link" target="_blank" rel="noreferrer" href={`https://open.spotify.com/search/${encodeURIComponent(text.trim())}/podcastAndEpisodes`}>Spotify</a>
          </p>
        )}
      </form>
      {query && <LocalResults query={query} edition={edition} />}
      {query && active.map((id, i) => (
        <section key={id} className="mb-6">
          <h2 className="mb-2 text-lg font-semibold">{t(`provider.${id}`)}</h2>
          <Status loading={results[i].isLoading} error={results[i].isError} empty={results[i].data?.length === 0} />
          <ul className="grid gap-3 md:grid-cols-2">
            {results[i].data?.map((r) => <ResultCard key={r.id} result={r} />)}
          </ul>
        </section>
      ))}
    </>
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
  const items = feeds.items.filter((i) => normalize(`${i.title} ${i.summary}`).includes(needle)).slice(0, 30)
  if (!sources.length && !items.length) return null
  const live = (s: Source) => s.kind === 'radio' || s.kind === 'tv'
  return (
    <section className="mb-6">
      <h2 className="mb-2 text-lg font-semibold">{t('provider.local')}</h2>
      <ul className="grid gap-3 md:grid-cols-2">
        {sources.map((s) => (
          <SourceCard key={s.id} source={s}>
            {live(s) && <button className="btn-primary" onClick={() => play({ id: s.id, title: s.name, url: s.url, live: true, video: s.kind === 'tv' })}>▶ {t('live')}</button>}
          </SourceCard>
        ))}
        {items.map((i) => <ItemCard key={i.id} item={i} sourceName={inEdition.find((s) => s.id === i.sourceId)?.name ?? i.sourceId} />)}
      </ul>
    </section>
  )
}
