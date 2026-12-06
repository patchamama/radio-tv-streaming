import { Fragment, useState } from 'react'
import { Icon } from '../../shared/components/Icon'
import { useT } from '../../shared/i18n/prefs'
import { saveFile } from '../../shared/save-file'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { NAMES } from '../../shared/vocabulary/words'
import { tableRows, toDelimited } from './table-export'
import { Marked } from './Marked'
import { SentenceSoundButton, WordSoundButton } from './WordSoundButton'

/** Every word with its meaning, in one table, to see them all at a glance. A sentence unfolds from its row. */
export function WordTable({ entries, selected, toggle }: { entries: Entry[]; selected: Set<string>; toggle: (id: string) => void }) {
  const t = useT()
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [copied, setCopied] = useState(false)
  const withEnglish = entries.some((e) => e.lang !== 'en' && e.into !== 'en')
  const flip = (id: string) => setOpen((now) => {
    const next = new Set(now)
    if (!next.delete(id)) next.add(id)
    return next
  })
  const columns = 6 + (withEnglish ? 1 : 0)
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn" onClick={() => saveFile('vocabulary-table.csv', new Blob([`\uFEFF${toDelimited(tableRows(entries), ',')}`], { type: 'text/csv;charset=utf-8' }))}><Icon name="download" size={16} />{t('vExportTable')}</button>
        <button type="button" className="btn" onClick={() => {
          void navigator.clipboard?.writeText(toDelimited(tableRows(entries), '\t')).then(() => setCopied(true))
        }}>{t('vCopyTable')}</button>
        {copied && <span role="status" className="text-sm">{t('vCopied')}</span>}
      </div>
      <div className="word-table-wrap">
        <table className="word-table">
          <caption className="sr-only">{t('vTableCaption')}</caption>
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">{t('vSelect')}</span></th>
              <th scope="col">{t('vColWord')}</th>
              <th scope="col">{t('vColMeaning')}</th>
              {withEnglish && <th scope="col">{t('vColEnglish')}</th>}
              <th scope="col">{t('vColCategories')}</th>
              <th scope="col">{t('vColFavourite')}</th>
              <th scope="col">{t('vColKnown')}</th>
              <th scope="col"><span className="sr-only">{t('vColSentence')}</span></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <Fragment key={e.id}>
                <tr aria-selected={selected.has(e.id)} className={e.known ? 'is-known' : undefined}>
                  <td><input type="checkbox" aria-label={`${t('vSelect')}: ${e.word}`} checked={selected.has(e.id)} onChange={() => toggle(e.id)} /></td>
                  <th scope="row" lang={e.lang} title={NAMES[e.lang] ?? e.lang}>{e.word}<WordSoundButton entry={e} /></th>
                  <td lang={e.into}>{e.translation ?? '…'}</td>
                  {withEnglish && <td lang="en">{e.lang === 'en' || e.into === 'en' ? '' : (e.english ?? e.details?.english ?? '')}</td>}
                  <td>{(e.categories ?? []).map((c) => <span key={c} className="chip">{c}</span>)}</td>
                  <td><button type="button" className="icon-action" aria-pressed={!!e.favorite} aria-label={`${t(e.favorite ? 'wUnfavourite' : 'wFavourite')}: ${e.word}`} title={t(e.favorite ? 'wUnfavourite' : 'wFavourite')} onClick={() => useVocabulary.getState().setFavorite([e.id], !e.favorite)}>{e.favorite ? '★' : '☆'}</button></td>
                  <td><input type="checkbox" aria-label={`${t('vKnown')}: ${e.word}`} checked={!!e.known} onChange={(ev) => useVocabulary.getState().setKnown([e.id], ev.target.checked)} /></td>
                  <td>
                    <button type="button" className="icon-action" aria-expanded={open.has(e.id)} aria-label={`${t(open.has(e.id) ? 'vHideSentence' : 'vShowSentence')}: ${e.word}`} title={t(open.has(e.id) ? 'vHideSentence' : 'vShowSentence')} onClick={() => flip(e.id)}>
                      <Icon name="text" size={16} />
                    </button>
                  </td>
                </tr>
                {open.has(e.id) && (
                  <tr className="word-table-sentence">
                    <td />
                    <td colSpan={columns}>
                      <p lang={e.lang}><Marked line={e.line} word={e.word} /></p>
                      {e.lineTranslation && <p lang={e.into} className="opacity-70"><Marked line={e.lineTranslation} word={e.translation ?? ''} /></p>}
                      <SentenceSoundButton entry={e} />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
