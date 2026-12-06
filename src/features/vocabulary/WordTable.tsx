import { useT } from '../../shared/i18n/prefs'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { NAMES } from '../../shared/vocabulary/words'

/** Every word with its meaning, in one table, to see them all at a glance. */
export function WordTable({ entries, selected, toggle }: { entries: Entry[]; selected: Set<string>; toggle: (id: string) => void }) {
  const t = useT()
  const withEnglish = entries.some((e) => e.lang !== 'en' && e.into !== 'en')
  return (
    <div className="word-table-wrap">
      <table className="word-table">
        <caption className="sr-only">{t('vTableCaption')}</caption>
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">{t('vSelect')}</span></th>
            <th scope="col">{t('vColWord')}</th>
            <th scope="col">{t('vColMeaning')}</th>
            {withEnglish && <th scope="col">{t('vColEnglish')}</th>}
            <th scope="col">{t('vColSentence')}</th>
            <th scope="col">{t('vColCategories')}</th>
            <th scope="col">{t('vColKnown')}</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id} aria-selected={selected.has(e.id)} className={e.known ? 'is-known' : undefined}>
              <td><input type="checkbox" aria-label={`${t('vSelect')}: ${e.word}`} checked={selected.has(e.id)} onChange={() => toggle(e.id)} /></td>
              <th scope="row" lang={e.lang} title={NAMES[e.lang] ?? e.lang}>{e.word}</th>
              <td lang={e.into}>{e.translation ?? '…'}</td>
              {withEnglish && <td lang="en">{e.lang === 'en' || e.into === 'en' ? '' : (e.english ?? e.details?.english ?? '')}</td>}
              <td lang={e.lang} className="word-table-line">{e.line}</td>
              <td>{(e.categories ?? []).map((c) => <span key={c} className="chip">{c}</span>)}</td>
              <td><input type="checkbox" aria-label={`${t('vKnown')}: ${e.word}`} checked={!!e.known} onChange={(ev) => useVocabulary.getState().setKnown([e.id], ev.target.checked)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
