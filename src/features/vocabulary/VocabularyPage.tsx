import { useEffect, useState } from 'react'
import { normalize } from '../../shared/catalog/filter'
import { useT } from '../../shared/i18n/prefs'
import { alive } from '../../shared/library/store'
import { saveFile } from '../../shared/save-file'
import { RepoSync } from '../../shared/vocabulary/RepoSync'
import { useVocabulary } from '../../shared/vocabulary/store'
import { translatePending, useTranslating } from '../../shared/vocabulary/translate'
import { NAMES } from '../../shared/vocabulary/words'
import { toCsv } from './export'
import { WordCard } from './WordCard'

export function VocabularyPage() {
  const t = useT()
  const words = useVocabulary((s) => s.words)
  const pair = useVocabulary((s) => s.pair)
  const percent = useTranslating((s) => s.percent)
  /** Language shown on the front of the cards, to learn from it; empty shows both. */
  const [show, setShow] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [order, setOrder] = useState<Record<string, number> | null>(null)
  const [text, setText] = useState('')
  // Words left waiting, for instance because the app was closed, are translated now.
  useEffect(() => void translatePending(), [])
  const entries = alive(words).sort((a, b) => (order ? (order[a.id] ?? 0) - (order[b.id] ?? 0) : b.at - a.at))
  const wanted = normalize(text.trim())
  const listed = entries.filter((e) => !wanted || normalize(`${e.word} ${e.translation ?? ''}`).includes(wanted))
  const languages = [...new Set([...pair, ...entries.flatMap((e) => [e.lang, e.into])])]
  const download = (name: string, content: string, type: string) => saveFile(name, new Blob([content], { type }))
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          {t('showSide')}
          <select className="field" value={show} onChange={(e) => {
            setShow(e.target.value)
            setOpen(null)
          }}>
            <option value="">{t('bothSides')}</option>
            {languages.map((l) => <option key={l} value={l}>{t('onlySide').replace('{language}', NAMES[l] ?? l)}</option>)}
          </select>
        </label>
        <button type="button" className="btn" onClick={() => {
          setOrder(Object.fromEntries(entries.map((e) => [e.id, Math.random()])))
          setOpen(null)
        }}>{t('shuffle')}</button>
        <input type="search" className="field min-w-40 flex-1" aria-label={t('search')} placeholder={t('search')} value={text} onChange={(e) => setText(e.target.value)} />
        <span className="flex items-center gap-2 text-sm">
          {t('download')}
          <button type="button" className="btn" onClick={() => download('vocabulary.csv', `\uFEFF${toCsv(entries)}`, 'text/csv;charset=utf-8')}>CSV</button>
          <button type="button" className="btn" onClick={() => download('vocabulary.json', JSON.stringify(entries, null, 1), 'application/json')}>JSON</button>
        </span>
      </div>
      {percent !== null && <p role="status" className="mb-2 text-sm">{t('loadingTranslator')} {percent}%</p>}
      <p className="mb-3 text-sm"><a className="link" href="#offline/stats">{t('statsLink')}</a></p>
      <div className="mb-3"><RepoSync /></div>
      {!entries.length && <p>{t('noWords')}</p>}
      <ul className="cards">
        {listed.map((e) => <WordCard key={e.id} entry={e} show={show} open={open === e.id} onToggle={() => setOpen(open === e.id ? null : e.id)} />)}
      </ul>
    </>
  )
}
