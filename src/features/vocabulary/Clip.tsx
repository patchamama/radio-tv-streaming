import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../../shared/components/Icon'
import { useT } from '../../shared/i18n/prefs'
import { playerElement } from '../../shared/player/element'
import { saveFile } from '../../shared/save-file'
import { useSpoken } from '../../shared/speech/useSpoken'
import { extensionOf, readClip } from '../../shared/vocabulary/clips'
import type { Entry } from '../../shared/vocabulary/store'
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

  useEffect(() => () => {
    audio.current?.pause()
    if (audio.current) URL.revokeObjectURL(audio.current.src)
    audio.current = null
  }, [clip])

  const read = async () => {
    const found = await readClip(e.id, clip.type).catch(() => null)
    setMissing(!found)
    return found
  }
  const play = async () => {
    if (!audio.current) {
      const found = await read()
      if (!found) return
      audio.current = new Audio(URL.createObjectURL(found))
    }
    const el = audio.current
    playerElement.current?.pause()
    el.onended = () => setPlaying(false)
    el.onpause = () => setPlaying(false)
    el.currentTime = 0
    setPlaying(true)
    await el.play().catch(() => setPlaying(false))
  }

  return (
    <div className="word-example">
      <div className={`flex items-start gap-2${folded && !playing ? ' justify-center' : ''}`}>
        <button type="button" className="icon-action shrink-0" aria-label={`${t('hearIt')}: ${e.word}`} title={t('hearIt')} onClick={() => void play()}><Icon name="play" /></button>
        <button type="button" className="icon-action shrink-0" aria-label={`${t('downloadSound')}: ${e.word}`} title={t('downloadSound')} onClick={() => void read().then((found) => found && saveFile(`${e.word.replace(/[^\p{L}\p{N} -]/gu, '')}.${extensionOf(clip.type)}`, found))}><Icon name="download" /></button>
        {/* Folded, the sentence shows only while it sounds: it would give the meaning away. */}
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
