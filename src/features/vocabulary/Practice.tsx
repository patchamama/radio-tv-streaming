import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { readClip } from '../../shared/vocabulary/clips'
import { takeFloor } from '../../shared/vocabulary/floor'
import { askable, indexOfWord, meaningsFor } from '../../shared/vocabulary/study'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { NAMES } from '../../shared/vocabulary/words'
import { watchWord } from './beep'

type Mode = 'context' | 'audio'
const ROUND = 10

const shuffled = <T,>(list: T[]) => [...list].sort(() => Math.random() - 0.5)

function Marked({ line, word }: { line: string; word: string }): ReactNode {
  const at = line.toLowerCase().indexOf(word.toLowerCase())
  if (at < 0) return line
  return <>{line.slice(0, at)}<mark>{line.slice(at, at + word.length)}</mark>{line.slice(at + word.length)}</>
}

/** Asks for the meaning of words, from their sentence or from their sound, among others of the vocabulary. */
export function Practice({ entries, categories }: { entries: Entry[]; categories: string[] }) {
  const t = useT()
  const [mode, setMode] = useState<Mode>('context')
  const [withKnown, setWithKnown] = useState(false)
  const [category, setCategory] = useState('')
  const [round, setRound] = useState<{ ids: string[]; at: number; right: number } | null>(null)
  const [empty, setEmpty] = useState(false)
  const current = round && round.at < round.ids.length ? entries.find((e) => e.id === round.ids[round.at]) : undefined

  const start = () => {
    const pool = askable(entries, { known: withKnown, category, sound: mode === 'audio' })
    setEmpty(!pool.length)
    setRound(pool.length ? { ids: shuffled(pool).slice(0, ROUND).map((e) => e.id), at: 0, right: 0 } : null)
  }

  return (
    <section className="practice" aria-label={t('vPractice')}>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span role="group" aria-label={t('vPractice')} className="flex gap-1">
          {(['context', 'audio'] as const).map((m) => (
            <button key={m} type="button" className={mode === m ? 'btn-primary' : 'btn'} aria-pressed={mode === m} onClick={() => {
              setMode(m)
              setRound(null)
            }}>{t(m === 'context' ? 'vPracticeContext' : 'vPracticeAudio')}</button>
          ))}
        </span>
        {categories.length > 0 && (
          <select className="field" aria-label={t('vCategory')} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">{t('vAllCategories')}</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        <label className="flex items-center gap-2"><input type="checkbox" checked={withKnown} onChange={(e) => setWithKnown(e.target.checked)} />{t('vIncludeKnown')}</label>
        <button type="button" className="btn-primary" onClick={start}>{t('vStart')}</button>
      </div>
      {empty && <p role="status">{t(mode === 'audio' ? 'vNoSoundFor' : 'vNothingToAsk')}</p>}
      {mode === 'audio' && !round && !empty && <p className="hint">{t('vListenFirst')}</p>}
      {round && !current && <p role="status" className="practice-answer-right">{t('vDone').replace('{right}', String(round.right)).replace('{total}', String(round.ids.length))}</p>}
      {round && current && (
        <Question
          key={`${round.at}:${current.id}`}
          entry={current}
          all={entries.filter((e) => !e.deleted)}
          mode={mode}
          position={round.at}
          right={round.right}
          total={round.ids.length}
          next={(right) => setRound({ ...round, at: round.at + 1, right: round.right + (right ? 1 : 0) })}
        />
      )}
    </section>
  )
}

function Question({ entry, all, mode, position, right, total, next }: { entry: Entry; all: Entry[]; mode: Mode; position: number; right: number; total: number; next: (right: boolean) => void }) {
  const t = useT()
  const options = useMemo(() => meaningsFor(entry, all), [entry, all])
  const [chosen, setChosen] = useState('')
  const [checked, setChecked] = useState(false)
  const sound = mode === 'audio'
  const [heard, setHeard] = useState(!sound)
  const [replays, setReplays] = useState(0)
  const [problem, setProblem] = useState(false)
  const done = useRef(() => {})

  useEffect(() => {
    if (!sound || !entry.clip) return
    let gone = false
    let stopWatching = () => {}
    let audio: HTMLAudioElement | null = null
    const quiet = () => {
      stopWatching()
      audio?.pause()
    }
    const giveBack = takeFloor(quiet)
    done.current = giveBack
    void readClip(entry.id, entry.clip.type).then(async (blob) => {
      if (gone) return
      if (!blob) {
        setProblem(true)
        setHeard(true)
        return giveBack()
      }
      const url = URL.createObjectURL(blob)
      audio = new Audio(url)
      const at = indexOfWord(entry.clip!.words, entry.word)
      const word = at >= 0 ? entry.clip!.words![at] : null
      // A beep as the word begins and another as it ends, while the sentence goes on.
      if (word) stopWatching = watchWord(audio, word.start, word.end)
      audio.onended = () => {
        stopWatching()
        setHeard(true)
        giveBack()
      }
      await audio.play().catch(() => {
        setHeard(true)
        giveBack()
      })
    })
    return () => {
      gone = true
      quiet()
      giveBack()
      if (audio) URL.revokeObjectURL(audio.src)
    }
  }, [sound, entry, replays])

  const correct = chosen === entry.translation
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm opacity-70" role="status">{t('vScore').replace('{right}', String(right)).replace('{total}', String(position))} · {position + 1}/{total}</p>
      {sound && !checked ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="hint">{heard ? '' : t('vListenFirst')}</p>
          <button type="button" className="btn" onClick={() => {
            setHeard(false)
            setReplays(replays + 1)
          }}>{t('vReplay')}</button>
          {problem && <p role="status" className="hint">{t('soundGone')}</p>}
        </div>
      ) : (
        <>
          <p className="practice-word" lang={entry.lang}>{entry.word} <span className="chip">{NAMES[entry.lang] ?? entry.lang}</span></p>
          <p lang={entry.lang}><Marked line={entry.line} word={entry.word} /></p>
        </>
      )}
      <label className="flex flex-col gap-1">
        <span className="font-medium">{t('vChooseMeaning')}</span>
        <select size={5} className="field practice-list" aria-label={t('vMeaningList')} lang={entry.into} value={chosen} disabled={checked || !heard} onChange={(e) => setChosen(e.target.value)}>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </label>
      {!checked ? (
        <div><button type="button" className="btn-primary" disabled={!chosen} onClick={() => setChecked(true)}>{t('vCheck')}</button></div>
      ) : (
        <>
          <p role="status" className={correct ? 'practice-answer-right' : 'practice-answer-wrong'}>{correct ? t('vRight') : t('vWrong').replace('{answer}', entry.translation ?? '')}</p>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!entry.known} onChange={(e) => useVocabulary.getState().setKnown([entry.id], e.target.checked)} />
            {t('vAlreadyKnow')}
          </label>
          <div><button type="button" className="btn-primary" onClick={() => next(correct)}>{t('vNext')}</button></div>
        </>
      )}
    </div>
  )
}
