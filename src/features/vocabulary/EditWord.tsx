import { useEffect, useState } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { keepClip, pieceOfRecording, removeClip } from '../../shared/vocabulary/clips'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { retry } from '../../shared/vocabulary/translate'
import { cleanWord } from '../../shared/vocabulary/words'
import { findInTranscripts, type Found } from './find'
import { Marked } from './Marked'

/** Changes the word of a card, or turns it into a whole phrase, and picks the sentence of the transcripts it is said in. */
export function EditWord({ entry, close }: { entry: Entry; close: () => void }) {
  const t = useT()
  const [text, setText] = useState(entry.word)
  const [found, setFound] = useState<Found[]>([])
  const [looked, setLooked] = useState(false)
  /** -1 keeps the sentence the card has. */
  const [at, setAt] = useState(-1)
  const look = async (word: string) => {
    setFound(await findInTranscripts(cleanWord(word) || entry.word, entry.lang))
    setLooked(true)
    setAt(-1)
  }
  useEffect(() => {
    let gone = false
    void findInTranscripts(entry.word, entry.lang).then((all) => {
      if (gone) return
      setFound(all)
      setLooked(true)
    })
    return () => void (gone = true)
  }, [entry.word, entry.lang])
  const word = cleanWord(text)
  const chosen = found[at]

  const save = () => {
    if (!word) return
    const { change } = useVocabulary.getState()
    if (chosen) {
      change(entry.id, {
        word,
        line: chosen.line.text,
        start: chosen.line.start,
        source: { title: chosen.recording.track.title, channel: chosen.recording.track.channel ?? chosen.recording.track.id },
        translation: undefined,
        lineTranslation: undefined,
        details: undefined,
        english: undefined,
        problem: undefined,
        clip: undefined,
        state: 'waiting',
      })
      void removeClip(entry.id).catch(() => {}).then(() => keepClip(entry.id, chosen.line, pieceOfRecording(chosen.recording)))
    } else if (word !== entry.word) {
      change(entry.id, { word, translation: undefined, details: undefined, english: undefined, problem: undefined, state: 'waiting' })
    } else return close()
    void retry(entry.id)
    close()
  }

  return (
    <form className="word-edit flex flex-col gap-2 text-sm" aria-label={t('editWordTitle')} onSubmit={(e) => {
      e.preventDefault()
      save()
    }}>
      <h3 className="word-part">{t('editWordTitle')}</h3>
      <label className="flex flex-col gap-1">
        {t('editWordText')}
        <input className="field word-input" lang={entry.lang} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={() => void look(text)}>{t('editLookUp')}</button>
        {chosen && <button type="button" className="btn" onClick={() => setText(chosen.line.text)}>{t('editUseSentence')}</button>}
      </div>
      <fieldset className="flex flex-col gap-1">
        <legend className="font-medium">{t('editChooseSentence')}</legend>
        <label className="flex items-start gap-2">
          <input type="radio" name={`sentence-${entry.id}`} checked={at === -1} onChange={() => setAt(-1)} />
          <span><strong>{t('editKeepSentence')}:</strong> <span lang={entry.lang}><Marked line={entry.line} word={word} /></span></span>
        </label>
        {found.map((f, i) => (
          <label key={`${f.recording.id}:${f.line.start}`} className="flex items-start gap-2">
            <input type="radio" name={`sentence-${entry.id}`} checked={at === i} onChange={() => setAt(i)} />
            <span><em>{f.recording.track.title}</em>: <span lang={entry.lang}><Marked line={f.line.text} word={word} /></span></span>
          </label>
        ))}
        {looked && !found.length && <p className="opacity-70">{t('editNoSentences')}</p>}
      </fieldset>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={!word}>{t('editSave')}</button>
        <button type="button" className="btn" onClick={close}>{t('editCancel')}</button>
      </div>
    </form>
  )
}
