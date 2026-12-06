import { useState, type ReactNode } from 'react'
import { Icon } from '../../shared/components/Icon'
import { formatTime, formatWhen } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { useLlm } from '../../shared/llm/config'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { askModel, retry } from '../../shared/vocabulary/translate'
import { NAMES } from '../../shared/vocabulary/words'
import { Clip } from './Clip'
import { WordSoundButton } from './WordSoundButton'
import { EditWord } from './EditWord'

/** The sentence with the word marked where it stands. */
function Marked({ line, word }: { line: string; word: string }): ReactNode {
  const at = line.toLowerCase().indexOf(word.toLowerCase())
  if (at < 0) return line
  return <>{line.slice(0, at)}<mark>{line.slice(at, at + word.length)}</mark>{line.slice(at + word.length)}</>
}

/** The text of a word in a language, and that language: the word itself or its translation. */
const side = (e: Entry, language: string) => (language && e.into === language ? { text: e.translation ?? '…', lang: e.into } : { text: e.word, lang: e.lang })

export function WordCard({ entry: e, show, learning, open, onToggle, selected, onSelect }: { entry: Entry; show: string; learning: boolean; open: boolean; onToggle: () => void; selected: boolean; onSelect: () => void }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const front = side(e, show)
  const model = useLlm((s) => s.kind)
  const [asking, setAsking] = useState(false)
  const [editing, setEditing] = useState(false)
  const refresh = t(model === 'off' ? 'translateAgain' : 'improveCard')
  const languages = t('fromTo').replace('{from}', NAMES[e.lang] ?? e.lang).replace('{to}', NAMES[e.into] ?? e.into)
  return (
    <li className={`card word-card${open ? ' is-open' : ''}${e.known ? ' is-known' : ''}`} aria-selected={selected}>
      <p className="word-langs" aria-label={languages} title={languages}>
        <span>{e.lang.slice(0, 2).toUpperCase()}</span>
        <span>{e.into.slice(0, 2).toUpperCase()}</span>
      </p>
      <button type="button" className="word-front" aria-expanded={open} disabled={learning} onClick={onToggle}>
        <span lang={front.lang} className="word-head">{front.text}</span>
        {open ? (
          <span lang={front.lang === e.lang ? e.into : e.lang} className="word-meaning">{front.lang === e.lang ? (e.translation ?? (e.state === 'failed' ? t('translationMissing') : '…')) : e.word}</span>
        ) : (
          <span className="word-tap">{t('touchForMeaning')}</span>
        )}
      </button>
      <div className="word-tools">
        <WordSoundButton entry={e} />
        <button type="button" className="icon-action" aria-pressed={!!e.favorite} aria-label={`${t(e.favorite ? 'wUnfavourite' : 'wFavourite')}: ${e.word}`} title={t(e.favorite ? 'wUnfavourite' : 'wFavourite')} onClick={() => useVocabulary.getState().setFavorite([e.id], !e.favorite)}>{e.favorite ? '★' : '☆'}</button>
        {open && <button type="button" className="btn" aria-expanded={editing} onClick={() => setEditing(!editing)}>{t('editWord')}</button>}
      </div>
      {editing && <EditWord entry={e} close={() => setEditing(false)} />}
      {open && <h3 className="word-part">{t('inThisSentence')}</h3>}
      {/* The sound is at hand on the card itself; unfolded, with its sentence. */}
      <div className={open ? 'word-quote' : undefined}>
        {e.clip && <Clip entry={e} clip={e.clip} folded={!open} />}
        {open && !e.clip && <p lang={e.lang}><Marked line={e.line} word={e.word} /></p>}
        {open && e.lineTranslation && <p lang={e.into} className="word-said">{e.lineTranslation}</p>}
      </div>
      {open && (
        <div className="flex flex-col text-sm">
          {!e.clip && <p className="mt-1 opacity-70">{t('noSoundKept')}</p>}
          {e.details && (
            <>
              <h3 className="word-part">{t('frequentTranslations')}</h3>
              <ul aria-label={t('frequentTranslations')} className="word-chips" lang={e.into}>
                {e.details.frequent.map((word, i) => <li key={i}>{word}</li>)}
              </ul>
              <h3 className="word-part">{t('inEnglish')}</h3>
              <p lang="en" className="text-base">{e.details.english}</p>
              {e.details.examples.length > 0 && (
                <>
                  <h3 className="word-part">{t('examples')}</h3>
                  <ol aria-label={t('examples')} className="word-examples">
                    {e.details.examples.map((example, i) => (
                      <li key={i}>
                        <span lang={e.lang} className="block"><Marked line={example.text} word={e.word} /></span>
                        <span lang={e.into} className="word-said block">{example.translation}</span>
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </>
          )}
          {e.lang !== 'en' && e.into !== 'en' && !e.details && (
            <label className="word-edit">
              <span>{t('inEnglish')}</span>
              <input key={e.english} className="field min-w-0 flex-1" lang="en" defaultValue={e.english ?? ''} onBlur={(event) => {
                const value = event.target.value.trim()
                if (value !== (e.english ?? '')) useVocabulary.getState().change(e.id, { english: value || undefined })
              }} />
            </label>
          )}
          <label className="word-edit">
            <span>{t('translationLabel')}</span>
            <input key={e.translation} className="field min-w-0 flex-1" lang={e.into} defaultValue={e.translation ?? ''} onBlur={(event) => {
              const value = event.target.value.trim()
              if (value !== (e.translation ?? '')) useVocabulary.getState().change(e.id, { translation: value || undefined, state: 'done' })
            }} />
          </label>
          {e.problem && <p role="status" className="hint">{e.problem === 'locked' ? t('vaultLocked') : `${t('modelFailed')}: ${e.problem}`}</p>}
        </div>
      )}
      {(e.categories?.length ?? 0) > 0 && <p className="px-1">{e.categories!.map((c) => <span key={c} className="chip">{c}</span>)}</p>}
      <div className="word-foot">
        <label className="flex items-center gap-1 text-xs">
          <input type="checkbox" aria-label={`${t('vSelect')}: ${e.word}`} checked={selected} onChange={onSelect} />
          {t(selected ? 'vSelectedOne' : 'vSelectOne')}
        </label>
        <label className="flex items-center gap-1 text-xs">
          <input type="checkbox" aria-label={`${t('vKnown')}: ${e.word}`} checked={!!e.known} onChange={(ev) => useVocabulary.getState().setKnown([e.id], ev.target.checked)} />
          {t('vKnown')}
        </label>
        {open && (
          <p className="min-w-0 flex-1 text-xs opacity-70">
            {e.source.url ? <a className="link" href={e.source.url} target="_blank" rel="noreferrer">{e.source.title}</a> : e.source.title}
            <span className="block">{[e.start === undefined ? '' : formatTime(e.start), formatWhen(new Date(e.at).toISOString(), lang)].filter(Boolean).join(', ')}</span>
          </p>
        )}
        <button type="button" className={`icon-action${asking ? ' is-working' : ''}`} disabled={asking} aria-label={`${refresh}: ${e.word}`} title={refresh} onClick={() => {
          setAsking(true)
          void (model === 'off' ? retry(e.id) : askModel(e.id)).finally(() => setAsking(false))
        }}><Icon name="refresh" /></button>
        {open && <button type="button" className="icon-action" aria-label={`${t('delete')}: ${e.word}`} title={t('delete')} onClick={() => useVocabulary.getState().remove(e.id)}><Icon name="trash" /></button>}
      </div>
    </li>
  )
}
