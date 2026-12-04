import { useInfiniteQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { archiveSearch } from '../../shared/archive'
import { available } from '../../shared/catalog/available'
import { filterSources } from '../../shared/catalog/filter'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { FilterPanel } from '../../shared/components/FilterPanel'
import { LoadMore } from '../../shared/components/LoadMore'
import { ResultCard } from '../../shared/components/ResultCard'
import { SourceCard } from '../../shared/components/SourceCard'
import { Status } from '../../shared/components/Status'
import { REGIONS } from '../../shared/editions'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { type Edition, type Level } from '../../shared/types'

const LANGUAGES: { edition: Edition; name: string }[] = [
  { edition: 'de', name: 'Deutsch' },
  { edition: 'en-GB', name: 'English' },
  { edition: 'es-ES', name: 'Español' },
]
const PAGE = 40
const GENRES = ['fiction', 'children', 'poetry', 'history', 'philosophy', 'mystery']

export function AudiobooksPage() {
  const t = useT()
  const catalog = useCatalog()
  const [edition, setEdition] = useState<Edition>(() => {
    const preferred = usePrefs.getState().edition.slice(0, 2)
    return LANGUAGES.find((l) => l.edition.startsWith(preferred) && preferred)?.edition ?? 'de'
  })
  const [genre, setGenre] = useState('')
  const [level, setLevel] = useState<Level | ''>('')
  const [text, setText] = useState('')
  const terms = text.replace(/[^\p{L}\p{N} ]/gu, ' ').trim()
  const books = useInfiniteQuery({
    queryKey: ['audiobooks', edition, genre, terms],
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.length === PAGE ? pages.length + 1 : undefined),
    queryFn: ({ pageParam }: { pageParam: number }) =>
      archiveSearch(
        [`collection:librivoxaudio`, `language:(${REGIONS[edition].archive.join(' OR ')})`, genre && `subject:(${genre})`, terms && `(${terms})`]
          .filter(Boolean)
          .join(' AND '),
        PAGE,
        pageParam,
      ),
  })
  const found = books.data?.pages.flat()
  const sameLanguage = (e: Edition) => e.slice(0, 2) === edition.slice(0, 2)
  const { levels } = available((catalog.data ?? []).filter((s) => sameLanguage(s.edition)), { kinds: ['audiobook'] })
  // A level left over from another language is ignored.
  const chosen = levels.includes(level as Level) ? level : ''
  const sites = filterSources(catalog.data ?? [], { kinds: ['audiobook'], level: chosen }).filter((s) => sameLanguage(s.edition))
  return (
    <>
      <FilterPanel active={[edition, genre && t(`genre.${genre}` as 'genre.fiction'), chosen, text]}>
        <select className="field" aria-label={t('audioLanguage')} value={edition} onChange={(e) => setEdition(e.target.value as Edition)}>
          {LANGUAGES.map((l) => <option key={l.edition} value={l.edition}>{l.name}</option>)}
        </select>
        <select className="field" aria-label={t('genre')} value={genre} onChange={(e) => setGenre(e.target.value)}>
          <option value="">{t('all')}</option>
          {GENRES.map((g) => <option key={g} value={g}>{t(`genre.${g}` as 'genre.fiction')}</option>)}
        </select>
        {levels.length > 0 && (
          <select className="field" aria-label={t('level')} value={chosen} onChange={(e) => setLevel(e.target.value as Level | '')}>
            <option value="">{t('level')}: {t('all')}</option>
            {levels.map((l) => <option key={l}>{l}</option>)}
          </select>
        )}
        <input className="field" type="search" aria-label={t('search')} placeholder={t('search')} value={text} onChange={(e) => setText(e.target.value)} />
      </FilterPanel>
      {sites.length > 0 && (
        <ul className="cards mb-6">
          {sites.map((s) => <SourceCard key={s.id} source={s} />)}
        </ul>
      )}
      {!chosen && (
        <>
          <h2 className="mb-2 text-lg font-semibold">LibriVox</h2>
          <Status loading={books.isLoading} error={books.isError && !found} empty={found?.length === 0} />
          <ul className="cards">
            {found?.map((d) => (
              <ResultCard key={d.identifier} result={{
                id: `ia:${d.identifier}`, title: d.title, subtitle: [d.creator].flat().filter(Boolean).join(', '),
                plays: d.downloads, archiveId: d.identifier, link: `https://archive.org/details/${encodeURIComponent(d.identifier)}`,
              }} />
            ))}
          </ul>
          {books.hasNextPage && !books.isFetchNextPageError && <LoadMore busy={books.isFetchingNextPage} onMore={() => void books.fetchNextPage()} />}
          {books.isFetchNextPageError && <button className="btn mt-4" onClick={() => void books.fetchNextPage()}>{t('more')}</button>}
        </>
      )}
    </>
  )
}
