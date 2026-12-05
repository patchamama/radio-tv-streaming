import { useState, type ReactNode } from 'react'
import { Icon } from '../../shared/components/Icon'
import { formatTime, formatWhen } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { useLlm } from '../../shared/llm/config'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { askModel, retry } from '../../shared/vocabulary/translate'
import { NAMES } from '../../shared/vocabulary/words'
import { Clip } from './Clip'

/** The sentence with the word marked where it stands. */
function Marked({ line, word }: { line: string; word: string }): ReactNode {
  const at = line.toLowerCase().indexOf(word.toLowerCase())
  if (at < 0) return line
  return <>{line.slice(0, at)}<mark>{line.slice(at, at + word.length)}</mark>{line.slice(at + word.length)}</>
}

/** The text of a word in a language, and that language: the word itself or its translation. */
const side = (e: Entry, language: string) => (language && e.into === language ? { text: e.translation ?? '…', lang: e.into } : { text: e.word, lang: e.lang })

export function WordCard({ entry: e, show, open, onToggle }: { entry: Entry; show: string; open: boolean; onToggle: () => void }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const front = side(e, show)
  const model = useLlm((s) => s.kind)
  const [asking, setAsking] = useState(false)
  return (
    <li className="card word-card">
      <button type="button" className="word-front" aria-expanded={open} onClick={onToggle}>
        <span lang={front.lang} className="text-xl font-semibold">{front.text}</span>
        {(!show || open) && (
          <span lang={front.lang === e.lang ? e.into : e.lang} className="opacity-80">{front.lang === e.lang ? (e.translation ?? (e.state === 'failed' ? t('translationMissing') : '…')) : e.word}</span>
        )}
      </button>
      {open && (
        <div className="mt-3 flex flex-col gap-2 text-sm">
          <p className="opacity-70">{NAMES[e.lang] ?? e.lang} → {NAMES[e.into] ?? e.into}</p>
          <label className="flex items-center gap-2">
            <span>{t('translationLabel')}</span>
            <input key={e.translation} className="field min-w-0 flex-1" lang={e.into} defaultValue={e.translation ?? ''} onBlur={(event) => {
              const value = event.target.value.trim()
              if (value !== (e.translation ?? '')) useVocabulary.getState().change(e.id, { translation: value || undefined, state: 'done' })
            }} />
          </label>
          <p lang={e.lang} className="text-base"><Marked line={e.line} word={e.word} /></p>
          {e.lineTranslation && <p lang={e.into} className="italic opacity-80">{e.lineTranslation}</p>}
          {e.clip && <Clip entry={e} clip={e.clip} />}
          {e.details && (
            <>
              <dl className="word-details">
                <dt>{t('frequentTranslations')}</dt>
                <dd lang={e.into}>{e.details.frequent.join(', ')}</dd>
                <dt>{t('inEnglish')}</dt>
                <dd lang="en">{e.details.english}</dd>
              </dl>
              {e.details.examples.length > 0 && (
                <ol aria-label={t('examples')} className="list-decimal pl-5">
                  {e.details.examples.map((example, i) => (
                    <li key={i}>
                      <span lang={e.lang} className="block"><Marked line={example.text} word={e.word} /></span>
                      <span lang={e.into} className="block italic opacity-80">{example.translation}</span>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
          {e.problem && <p role="status" className="hint">{e.problem === 'locked' ? t('vaultLocked') : `${t('modelFailed')}: ${e.problem}`}</p>}
          <p className="opacity-70">
            {e.source.url ? <a className="link" href={e.source.url} target="_blank" rel="noreferrer">{e.source.title}</a> : e.source.title}
            {e.start !== undefined && ` · ${formatTime(e.start)}`} · {formatWhen(new Date(e.at).toISOString(), lang)}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {model !== 'off' && (
              <button type="button" className="btn" disabled={asking} onClick={() => {
                setAsking(true)
                void askModel(e.id).finally(() => setAsking(false))
              }}>{asking ? '…' : t('askModel')}</button>
            )}
            {e.state === 'failed' && <button type="button" className="btn" onClick={() => void retry(e.id)}>{t('translateAgain')}</button>}
            <button type="button" className="icon-action" aria-label={`${t('delete')}: ${e.word}`} title={t('delete')} onClick={() => useVocabulary.getState().remove(e.id)}><Icon name="trash" /></button>
          </div>
        </div>
      )}
    </li>
  )
}
