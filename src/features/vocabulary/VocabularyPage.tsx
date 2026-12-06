import { useEffect, useState } from 'react'
import { Icon } from '../../shared/components/Icon'
import { normalize } from '../../shared/catalog/filter'
import { useT } from '../../shared/i18n/prefs'
import { alive } from '../../shared/library/store'
import { useLlm } from '../../shared/llm/config'
import { saveFile } from '../../shared/save-file'
import { RepoSync } from '../../shared/vocabulary/RepoSync'
import { useVocabulary } from '../../shared/vocabulary/store'
import { translatePending, useTranslating } from '../../shared/vocabulary/translate'
import { NAMES } from '../../shared/vocabulary/words'
import { AddWord } from './AddWord'
import { Bulk } from './Bulk'
import { Practice } from './Practice'
import { LearnAudio } from './LearnAudio'
import { WordTable } from './WordTable'
import { toCsv } from './export'
import { MIME, toDocx, toMarkdown, toPdf, toXlsx } from './doc-export'
import { exportLinks } from './export-links'
import { ImproveAll } from './ImproveAll'
import { packWords } from './package'
import { WordCard } from './WordCard'

export function VocabularyPage() {
  const t = useT()
  const words = useVocabulary((s) => s.words)
  const pair = useVocabulary((s) => s.pair)
  const study = useVocabulary((s) => s.study)
  const model = useLlm((s) => s.kind)
  const percent = useTranslating((s) => s.percent)
  /** Language shown on the front of the cards while reviewing; empty is the word as heard. */
  const [show, setShow] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [order, setOrder] = useState<Record<string, number> | null>(null)
  const [text, setText] = useState('')
  const [view, setView] = useState<'cards' | 'table' | 'practice' | 'audio'>('cards')
  const [category, setCategory] = useState('')
  const [hideKnown, setHideKnown] = useState(false)
  const [onlyFavourites, setOnlyFavourites] = useState(false)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const categories = useVocabulary((s) => s.categories)
  const toggle = (id: string) => setPicked((now) => {
    const next = new Set(now)
    if (!next.delete(id)) next.add(id)
    return next
  })
  // Words left waiting, for instance because the app was closed, are translated now.
  useEffect(() => void translatePending(), [])
  const entries = alive(words).sort((a, b) => (order ? (order[a.id] ?? 0) - (order[b.id] ?? 0) : b.at - a.at))
  const wanted = normalize(text.trim())
  const listed = entries.filter((e) => (!wanted || normalize(`${e.word} ${e.translation ?? ''}`).includes(wanted)) && (!category || e.categories?.includes(category)) && !(hideKnown && e.known) && (!onlyFavourites || !!e.favorite))
  // What was deleted meanwhile cannot stay selected.
  const ids = listed.filter((e) => picked.has(e.id)).map((e) => e.id)
  const languages = [...new Set([...pair, ...entries.flatMap((e) => [e.lang, e.into])])]
  const download = (name: string, content: string, type: string) => saveFile(name, new Blob([content], { type }))
  const [packed, setPacked] = useState<string | null>(null)
  const pack = async () => {
    setPacked('…')
    try {
      const { blob, silent } = await packWords(entries)
      saveFile('vocabulary.zip', blob)
      setPacked(silent ? t('withoutSound').replace('{count}', String(silent)) : null)
    } catch (error) {
      console.warn('The package could not be made:', error)
      setPacked(t('exportFailed'))
    }
  }
  return (
    <>
      <div className="vocab-toolbar">
        <div className="vocab-modes">
          <span role="group" aria-label={t('vocabulary')} className="seg">
            {([['cards', 'vCards', 'vocabulary'], ['table', 'vTable', 'index'], ['practice', 'vPractice', 'learning'], ['audio', 'vAudio', 'play']] as const).map(([mode, label, icon]) => (
              <button key={mode} type="button" className="seg-item" aria-pressed={view === mode} onClick={() => setView(mode)}><Icon name={icon} size={16} />{t(label)}</button>
            ))}
          </span>
          {view === 'cards' && (
            <span role="group" aria-label={t('studyMode')} className="seg">
              {([['review', 'refresh'], ['learn', 'learning']] as const).map(([mode, icon]) => (
                <button key={mode} type="button" className="seg-item" aria-pressed={study === mode} onClick={() => {
                  useVocabulary.setState({ study: mode })
                  setOpen(null)
                }}><Icon name={icon} size={16} />{t(mode)}</button>
              ))}
            </span>
          )}
        </div>
        {view !== 'practice' && (
          <div className="vocab-filters">
            <input type="search" className="field min-w-40 flex-1" aria-label={t('search')} placeholder={t('search')} value={text} onChange={(e) => setText(e.target.value)} />
            {categories.length > 0 && (
              <select className="field" aria-label={t('vCategory')} value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">{t('vAllCategories')}</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyFavourites} onChange={(e) => setOnlyFavourites(e.target.checked)} />{t('vOnlyFavourites')}</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hideKnown} onChange={(e) => setHideKnown(e.target.checked)} />{t('vHideKnown')}</label>
            {view === 'cards' && (
              <>
                <label className="flex items-center gap-2 text-sm">
                  {t('showSide')}
                  <select className="field" value={show} onChange={(e) => {
                    setShow(e.target.value)
                    setOpen(null)
                  }}>
                    <option value="">{t('asHeard')}</option>
                    {languages.map((l) => <option key={l} value={l}>{t('onlySide').replace('{language}', NAMES[l] ?? l)}</option>)}
                  </select>
                </label>
                <button type="button" className="btn" onClick={() => {
                  setOrder(Object.fromEntries(entries.map((e) => [e.id, Math.random()])))
                  setOpen(null)
                }}><Icon name="random" size={16} />{t('shuffle')}</button>
              </>
            )}
          </div>
        )}
        <span className="vocab-export">
          {t('download')}
          <button type="button" className="btn" onClick={() => download('vocabulary.csv', `\uFEFF${toCsv(entries)}`, 'text/csv;charset=utf-8')}>CSV</button>
          <button type="button" className="btn" onClick={() => download('vocabulary.json', JSON.stringify(entries, null, 1), 'application/json')}>JSON</button>
          {([['md', 'Markdown'], ['xlsx', 'Excel'], ['docx', 'Word'], ['pdf', 'PDF']] as const).map(([kind, label]) => (
            <button key={kind} type="button" className="btn" disabled={!entries.length} title={t('exportDocsNote')} onClick={() => void (async () => {
              const links = await exportLinks(entries)
              const make = { md: () => new Blob([toMarkdown(entries, links)], { type: MIME.md }), xlsx: () => toXlsx(entries, links), docx: () => toDocx(entries, links), pdf: () => toPdf(entries, links) }[kind]
              saveFile(`vocabulary.${kind}`, make())
            })()}>{label}</button>
          ))}
          <button type="button" className="btn-primary" disabled={!entries.length || packed === '…'} title={t('zipNote')} onClick={() => void pack()}>ZIP</button>
        </span>
      </div>
      {packed && <p role="status" className="mb-2 text-sm">{packed}</p>}
      {model !== 'off' && entries.length > 0 && <ImproveAll ids={entries.map((e) => e.id)} />}
      {percent !== null && <p role="status" className="mb-2 text-sm">{t('loadingTranslator')} {percent}%</p>}
      <p className="mb-3 text-sm"><a className="link" href="#offline/stats">{t('statsLink')}</a></p>
      <div className="mb-3"><RepoSync /></div>
      {!entries.length && <p>{t('noWords')}</p>}
      {view === 'practice' && <Practice entries={entries} categories={categories} />}
      {view === 'audio' && <LearnAudio entries={ids.length ? listed.filter((e) => picked.has(e.id)) : listed} selected={ids.length} />}
      {(view === 'cards' || view === 'table') && <Bulk ids={ids} categories={categories} everyone={() => setPicked(new Set(listed.map((e) => e.id)))} clear={() => setPicked(new Set())} />}
      {view === 'table' && <WordTable entries={listed} selected={picked} toggle={toggle} />}
      {view === 'cards' && (
        <ul className="cards">
          {listed.map((e) => <WordCard key={e.id} entry={e} show={show} learning={study === 'learn'} open={study === 'learn' || open === e.id} onToggle={() => setOpen(open === e.id ? null : e.id)} selected={picked.has(e.id)} onSelect={() => toggle(e.id)} />)}
          <AddWord />
        </ul>
      )}
    </>
  )
}
