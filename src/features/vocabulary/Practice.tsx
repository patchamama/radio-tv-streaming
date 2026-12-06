import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../../shared/components/Icon'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { readClip } from '../../shared/vocabulary/clips'
import { takeFloor } from '../../shared/vocabulary/floor'
import { askable, indexOfWord, meaningsFor } from '../../shared/vocabulary/study'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { NAMES } from '../../shared/vocabulary/words'
import { watchWord } from './beep'
import { WordGif } from './WordGif'
import { cheer } from './feedback'
import { Owl } from './Owl'
import { OWL_CHANCE, phrase } from './owl-phrases'
import { WordCard } from './WordCard'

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
  const [onlyFavourites, setOnlyFavourites] = useState(false)
  const giphy = usePrefs((s) => s.giphy)
  /** Whether a round was ever begun: from then on the button says to repeat. */
  const [started, setStarted] = useState(false)
  const [round, setRound] = useState<{ ids: string[]; at: number; right: number; log: { id: string; word: string; answer: string; right: boolean }[] } | null>(null)
  const [empty, setEmpty] = useState(false)
  const current = round && round.at < round.ids.length ? entries.find((e) => e.id === round.ids[round.at]) : undefined

  const start = () => {
    const pool = askable(entries, { known: withKnown, category, favorite: onlyFavourites, sound: mode === 'audio' })
    setEmpty(!pool.length)
    setStarted(true)
    setRound(pool.length ? { ids: shuffled(pool).slice(0, ROUND).map((e) => e.id), at: 0, right: 0, log: [] } : null)
  }

  return (
    <section className="practice" aria-label={t('vPractice')}>
      <div className="practice-setup">
        <span role="group" aria-label={t('vPractice')} className="seg">
          {(['context', 'audio'] as const).map((m) => (
            <button key={m} type="button" className="seg-item" aria-pressed={mode === m} onClick={() => {
              setMode(m)
              setRound(null)
            }}><Icon name={m === 'context' ? 'text' : 'play'} size={16} />{t(m === 'context' ? 'vPracticeContext' : 'vPracticeAudio')}</button>
          ))}
        </span>
        {categories.length > 0 && (
          <select className="field" aria-label={t('vCategory')} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">{t('vAllCategories')}</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyFavourites} onChange={(e) => setOnlyFavourites(e.target.checked)} />{t('vOnlyFavourites')}</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={withKnown} onChange={(e) => setWithKnown(e.target.checked)} />{t('vIncludeKnown')}</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={giphy} onChange={(e) => usePrefs.setState({ giphy: e.target.checked })} />{t('practiceGif')}</label>
        <button type="button" className="btn-primary" onClick={start}>{t(started ? 'vRepeat' : 'vStart')}</button>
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
          next={(right) => setRound({ ...round, at: round.at + 1, right: round.right + (right ? 1 : 0), log: [...round.log, { id: current.id, word: current.word, answer: current.translation ?? '', right }] })}
        />
      )}
      {round && round.log.length > 0 && (
        <section aria-label={t('vLastSeen')}>
          <h4 className="mt-3 text-sm font-medium">{t('vLastSeen')}</h4>
          <ol className="practice-log">
            {round.log.slice(-8).map((l, i) => (
              <li key={`${l.id}:${i}`}>
                <span className={l.right ? 'is-ok' : 'is-ko'} role="img" aria-label={t(l.right ? 'vLogRight' : 'vLogWrong')}>{l.right ? '✓' : '✗'}</span>
                <span lang={entries.find((e) => e.id === l.id)?.lang}>{l.word}</span> → <span>{l.answer}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </section>
  )
}

/** Plays the sound of a card, once at a time. With `beeps`, the start and the end of the word are marked. */
function useSound(entry: Entry) {
  const stopNow = useRef(() => {})
  const [playing, setPlaying] = useState(false)
  const [problem, setProblem] = useState(false)
  const [ended, setEnded] = useState(0)
  const play = useCallback(async (beeps: boolean) => {
    stopNow.current()
    const clip = entry.clip
    if (!clip) return
    let gone = false
    let stopWatching = () => {}
    let audio: HTMLAudioElement | null = null
    const quiet = () => {
      gone = true
      stopWatching()
      audio?.pause()
      if (audio) URL.revokeObjectURL(audio.src)
      setPlaying(false)
    }
    const giveBack = takeFloor(quiet)
    const stop = () => {
      quiet()
      giveBack()
    }
    stopNow.current = stop
    setPlaying(true)
    const blob = await readClip(entry.id, clip.type).catch(() => null)
    if (gone) return
    if (!blob) {
      setProblem(true)
      setEnded((n) => n + 1)
      return stop()
    }
    audio = new Audio(URL.createObjectURL(blob))
    const word = beeps ? clip.words?.[indexOfWord(clip.words, entry.word)] : undefined
    if (word) stopWatching = watchWord(audio, word.start, word.end, usePrefs.getState().beepPause)
    audio.onended = () => {
      setEnded((n) => n + 1)
      stop()
    }
    await audio.play().catch(() => {
      setEnded((n) => n + 1)
      stop()
    })
  }, [entry])
  useEffect(() => () => stopNow.current(), [])
  return { play, playing, problem, ended }
}

function Question({ entry, all, mode, position, right, total, next }: { entry: Entry; all: Entry[]; mode: Mode; position: number; right: number; total: number; next: (right: boolean) => void }) {
  const t = useT()
  const options = useMemo(() => meaningsFor(entry, all), [entry, all])
  const [chosen, setChosen] = useState('')
  const [checked, setChecked] = useState(false)
  const [transcript, setTranscript] = useState(false)
  const [card, setCard] = useState(false)
  const lang = usePrefs((s) => s.lang)
  const [owl, setOwl] = useState<string | null>(null)
  const sound = mode === 'audio'
  const { play, playing, problem, ended } = useSound(entry)
  // The sentence is heard first when the sound is what is asked about; the answer waits until it ends.
  const heard = !sound || !entry.clip || ended > 0 || problem
  useEffect(() => {
    if (sound && entry.clip) void play(true)
  }, [sound, entry, play])

  const correct = chosen === entry.translation
  const showWord = !sound || checked
  return (
    <div className="practice-question">
      <p className="practice-progress" role="status">{t('vScore').replace('{right}', String(right)).replace('{total}', String(position))} · {position + 1}/{total}</p>
      {sound && !checked && <p className="hint">{playing ? t('vListenFirst') : ''}</p>}
      {showWord && (
        <>
          <p className="practice-word" lang={entry.lang}>{entry.word} <span className="chip">{NAMES[entry.lang] ?? entry.lang}</span></p>
          <p lang={entry.lang} className="practice-sentence"><Marked line={entry.line} word={entry.word} /></p>
        </>
      )}
      {showWord && <WordGif entry={entry} />}
      {sound && !checked && transcript && <p lang={entry.lang} className="practice-sentence"><Marked line={entry.clip?.text ?? entry.line} word={entry.word} /></p>}
      <div className="practice-tools">
        {entry.clip && (
          <button type="button" className="btn" onClick={() => void play(sound)}><Icon name="play" size={16} />{t(sound ? 'vReplay' : 'hearIt')}</button>
        )}
        {sound && !checked && <button type="button" className="btn" aria-pressed={transcript} onClick={() => setTranscript(!transcript)}>{t(transcript ? 'vHideTranscript' : 'vShowTranscript')}</button>}
        <button type="button" className="btn" aria-pressed={card} onClick={() => setCard(!card)}>{t(card ? 'vHideCard' : 'vSeeCard')}</button>
        {problem && <p role="status" className="hint">{t('soundGone')}</p>}
      </div>
      {card && <ul className="cards"><WordCard entry={entry} show="" learning={false} open selected={false} onSelect={() => {}} onToggle={() => {}} /></ul>}
      <fieldset className="practice-options" disabled={checked || !heard}>
        <legend className="font-medium">{t('vChooseMeaning')}</legend>
        <div role="radiogroup" aria-label={t('vMeaningList')} lang={entry.into} className="practice-choices">
          {options.map((o) => {
            const state = checked ? (o === entry.translation ? ' is-right' : o === chosen ? ' is-wrong' : '') : ''
            return (
              <button key={o} type="button" role="radio" aria-checked={chosen === o} className={`practice-choice${chosen === o ? ' is-chosen' : ''}${state}`} onClick={() => setChosen(o)}>{o}</button>
            )
          })}
        </div>
      </fieldset>
      {!checked ? (
        <div><button type="button" className="btn-primary" disabled={!chosen || !heard} onClick={() => {
          setChecked(true)
          cheer(correct, entry.lang, lang)
          if (usePrefs.getState().owl && Math.random() < OWL_CHANCE) setOwl(phrase(lang, correct))
        }}>{t('vCheck')}</button></div>
      ) : (
        <>
          {owl && <Owl phrase={owl} right={correct} />}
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
