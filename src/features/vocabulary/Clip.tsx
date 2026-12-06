import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../../shared/components/Icon'
import { useT } from '../../shared/i18n/prefs'
import { saveFile } from '../../shared/save-file'
import { useSpoken } from '../../shared/speech/useSpoken'
import { extensionOf, readClip } from '../../shared/vocabulary/clips'
import type { Entry } from '../../shared/vocabulary/store'
import { takeFloor } from '../../shared/vocabulary/floor'
import { cleanWord } from '../../shared/vocabulary/words'

/** The sentence as it was said: hear it again with the word being said highlighted. */
export function Clip({ entry: e, clip, folded }: { entry: Entry; clip: NonNullable<Entry['clip']>; folded: boolean }) {
  const t = useT()
  const audio = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [missing, setMissing] = useState(false)
  const lines = useMemo(() => [{ start: 0, end: clip.words?.at(-1)?.end ?? 0, text: clip.text, words: clip.words }], [clip])
  const place = useCallback(() => audio.current?.currentTime ?? null, [])
  const spoken = useSpoken(lines, playing && clip.words ? place : null)

  /** Raised to call off a sound still being read. */
  const ticket = useRef(0)
  const giveBack = useRef(() => {})
  const quiet = useCallback(() => {
    ticket.current++
    audio.current?.pause()
    setPlaying(false)
  }, [])
  const finish = () => {
    quiet()
    giveBack.current()
  }

  useEffect(() => () => {
    quiet()
    giveBack.current()
    if (audio.current) URL.revokeObjectURL(audio.current.src)
    audio.current = null
  }, [clip, quiet])

  const read = async () => {
    const found = await readClip(e.id, clip.type).catch(() => null)
    setMissing(!found)
    return found
  }
  const play = async () => {
    giveBack.current = takeFloor(quiet)
    const mine = ++ticket.current
    if (!audio.current) {
      const found = await read()
      if (mine !== ticket.current) return
      if (!found) return giveBack.current()
      audio.current = new Audio(URL.createObjectURL(found))
    }
    const el = audio.current
    const over = () => {
      // A sound started again is not over.
      if (!el.paused && !el.ended) return
      setPlaying(false)
      giveBack.current()
    }
    el.onended = over
    el.onpause = over
    el.currentTime = 0
    setPlaying(true)
    await el.play().catch(finish)
  }

  return (
    <div className="word-example">
      <div className="flex flex-col gap-1">
      <div className={`flex items-center gap-2${folded && !playing ? ' justify-center' : ''}`}>
        <button type="button" className="icon-action shrink-0" aria-label={`${t('hearIt')}: ${e.word}`} title={t('hearIt')} onClick={() => void play()}><Icon name="play" /></button>
        {playing && <button type="button" className="icon-action shrink-0" aria-label={`${t('stopSound')}: ${e.word}`} title={t('stopSound')} onClick={finish}><Icon name="stopSave" /></button>}
        <button type="button" className="icon-action shrink-0" aria-label={`${t('downloadSound')}: ${e.word}`} title={t('downloadSound')} onClick={() => void read().then((found) => found && saveFile(`${e.word.replace(/[^\p{L}\p{N} -]/gu, '')}.${extensionOf(clip.type)}`, found))}><Icon name="download" /></button>
      </div>
        {/* Under the controls, not beside them. Folded, the sentence shows only while it sounds: it would give the meaning away. */}
        <span lang={e.lang} className="min-w-0" hidden={folded && !playing}>
          {folded && !playing ? null : clip.words
            ? clip.words.map((w, i) => (
                <span key={i}>{i > 0 && ' '}<span className="word" aria-current={playing && spoken?.[1] === i ? 'true' : undefined}>{cleanWord(w.text).toLowerCase() === e.word.toLowerCase() ? <mark>{w.text}</mark> : w.text}</span></span>
              ))
            : clip.text}
        </span>
      </div>
      {missing && <p role="status" className="hint">{t('soundGone')}</p>}
    </div>
  )
}
