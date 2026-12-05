import { useEffect, useRef, useState } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { keepClip, pieceOfRecording } from '../../shared/vocabulary/clips'
import { takeFloor } from '../../shared/vocabulary/floor'
import { useVocabulary } from '../../shared/vocabulary/store'
import { preview, type Preview } from '../../shared/vocabulary/translate'
import { cleanWord, NAMES, targetOf } from '../../shared/vocabulary/words'
import { findInTranscripts, type Found } from './find'

interface Draft {
  word: string
  lang: string
  found: Found[]
  at: number
}

/** The sound of the sentence found, to be heard before saving. */
function Sound({ found }: { found: Found }) {
  const t = useT()
  const [address, setAddress] = useState('')
  const giveBack = useRef(() => {})
  useEffect(() => {
    let url = ''
    let gone = false
    void pieceOfRecording(found.recording)(found.line).then((piece) => {
      if (!piece || gone) return
      url = URL.createObjectURL(piece.blob)
      setAddress(url)
    }).catch((error) => console.warn('The sound found could not be read:', error))
    return () => {
      gone = true
      giveBack.current()
      if (url) URL.revokeObjectURL(url)
    }
  }, [found])
  if (!address) return null
  return (
    <audio controls src={address} className="mt-2 w-full" aria-label={t('soundFound')}
      onPlay={(e) => {
        const el = e.currentTarget
        giveBack.current = takeFloor(() => el.pause())
      }}
      onPause={() => giveBack.current()}
      onEnded={() => giveBack.current()}
    />
  )
}

/** The empty card at the end: a word written by hand is looked up in the saved transcripts and translated. */
export function AddWord() {
  const t = useT()
  const pair = useVocabulary((s) => s.pair)
  const [text, setText] = useState('')
  const [chosen, setChosen] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [made, setMade] = useState<Preview | null>(null)
  const [translation, setTranslation] = useState('')
  const [busy, setBusy] = useState(false)
  /** Raised to drop what an abandoned search brings. */
  const ticket = useRef(0)
  const lang = chosen || pair[0]
  const word = cleanWord(text)
  const found = draft?.found[draft.at]

  const clear = () => {
    ticket.current++
    setDraft(null)
    setMade(null)
    setTranslation('')
    setBusy(false)
  }

  const show = async (next: Draft) => {
    clear()
    const mine = ticket.current
    setBusy(true)
    const result = await preview(next.word, next.found[next.at]?.line.text ?? next.word, next.lang, targetOf(next.lang, pair))
    if (mine !== ticket.current) return
    setBusy(false)
    setDraft(next)
    setMade(result)
    setTranslation(result.translation ?? '')
  }

  const look = async () => {
    if (!word) return
    clear()
    const mine = ticket.current
    setBusy(true)
    const matches = await findInTranscripts(word, lang)
    if (mine === ticket.current) await show({ word, lang, found: matches, at: 0 })
  }

  const save = () => {
    if (!draft) return
    const { add, change, words } = useVocabulary.getState()
    const into = targetOf(draft.lang, pair)
    const known = words[`${draft.lang}:${into}:${draft.word.toLowerCase()}`]
    // With nothing found, the sentence a word already has is worth more than the bare word.
    const id = !found && known && !known.deleted ? known.id : add(
      found
        ? { word: draft.word, lang: draft.lang, line: found.line.text, start: found.line.start, source: { title: found.recording.track.title, channel: found.recording.track.channel ?? found.recording.track.id } }
        : { word: draft.word, lang: draft.lang, line: draft.word, source: { title: t('addedByHand') } },
    )
    if (!id) return
    change(id, {
      translation: translation.trim() || undefined,
      state: translation.trim() ? 'done' : 'failed',
      details: made?.details,
      problem: made?.problem,
      ...(found && { lineTranslation: made?.lineTranslation }),
    })
    if (found) void keepClip(id, found.line, pieceOfRecording(found.recording))
    setText('')
    clear()
  }

  return (
    <li className="card word-card word-new">
      <form className="flex flex-col gap-2" onSubmit={(e) => {
        e.preventDefault()
        void look()
      }}>
        <h2 className="word-part">{t('addByHand')}</h2>
        <input className="field word-input" aria-label={t('wordToAdd')} placeholder={t('wordToAdd')} lang={lang} value={text} onChange={(e) => {
          setText(e.target.value)
          clear()
        }} />
        <div className="flex flex-wrap items-center gap-2">
          <select className="field" aria-label={t('wordLanguage')} value={lang} onChange={(e) => {
            setChosen(e.target.value)
            clear()
          }}>
            {pair.map((l) => <option key={l} value={l}>{NAMES[l] ?? l}</option>)}
          </select>
          <button type="submit" className="btn-primary" disabled={!word || busy}>{t('lookUp')}</button>
        </div>
      </form>
      {busy && <p role="status" className="hint">{t('lookingUp')}</p>}
      {draft && (
        <div className="flex flex-col text-sm">
          {found ? (
            <>
              <h3 className="word-part">{found.recording.track.title}, {t('sentenceOf').replace('{n}', String(draft.at + 1)).replace('{total}', String(draft.found.length))}</h3>
              <div className="word-quote">
                <p lang={draft.lang} className="text-base">{found.line.text}</p>
                {made?.lineTranslation && <p className="word-said">{made.lineTranslation}</p>}
                <Sound key={`${found.recording.id}-${found.line.start}`} found={found} />
              </div>
              {draft.found.length > 1 && <button type="button" className="btn mt-2 self-start" onClick={() => void show({ ...draft, at: (draft.at + 1) % draft.found.length })}>{t('anotherSentence')}</button>}
            </>
          ) : (
            <p className="hint mt-2">{t('notInTranscripts')}</p>
          )}
          {made?.problem && <p role="status" className="hint">{made.problem === 'locked' ? t('vaultLocked') : `${t('modelFailed')}: ${made.problem}`}</p>}
          <label className="word-edit">
            <span>{t('translationLabel')}</span>
            <input className="field min-w-0 flex-1" value={translation} onChange={(e) => setTranslation(e.target.value)} />
          </label>
          <div className="word-foot">
            <button type="button" className="btn" onClick={() => {
              setText('')
              clear()
            }}>{t('cancel')}</button>
            <button type="button" className="btn-primary" onClick={save}>{t('saveWord')}</button>
          </div>
        </div>
      )}
    </li>
  )
}
