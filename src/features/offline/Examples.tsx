import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../../shared/components/Icon'
import { formatTime } from '../../shared/format'
import { useT } from '../../shared/i18n/prefs'
import { playerElement } from '../../shared/player/element'
import { recordedSound } from '../../shared/recording/files'
import type { Recording } from '../../shared/recording/store'
import type { Line } from '../../shared/speech/session'
import { useSpoken } from '../../shared/speech/useSpoken'
import { keepClip, pieceOfRecording } from '../../shared/vocabulary/clips'
import { useVocabulary } from '../../shared/vocabulary/store'
import { translatePending } from '../../shared/vocabulary/translate'
import { keyOf, WORD, type WordCount } from './word-stats'

/** Sound taken before and after a line, so that no word is clipped. */
const AROUND = 0.2
const MOST = 30

/** A line with the chosen word marked, and the word being heard highlighted. */
function Example({ line, wanted, heard }: { line: Line; wanted: string; heard: number | null }) {
  const mark = (text: string): ReactNode => {
    const out: ReactNode[] = []
    let end = 0
    for (const match of text.matchAll(WORD)) {
      if (keyOf(match[0]) !== wanted) continue
      out.push(text.slice(end, match.index), <mark key={match.index}>{match[0]}</mark>)
      end = match.index + match[0].length
    }
    return [...out, text.slice(end)]
  }
  if (heard === null || !line.words) return <span>{mark(line.text)}</span>
  return (
    <span>
      {line.words.map((w, i) => (
        <span key={i}>{i > 0 && ' '}<span className="word" aria-current={i === heard ? 'true' : undefined}>{mark(w.text)}</span></span>
      ))}
    </span>
  )
}

export function Examples({ recording: r, lines, found }: { recording: Recording; lines: Line[]; found: WordCount }) {
  const t = useT()
  const audio = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState<number | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const [broken, setBroken] = useState(false)
  const place = useCallback(() => audio.current?.currentTime ?? null, [])
  const spoken = useSpoken(lines, playing === null ? null : place)

  useEffect(() => () => {
    audio.current?.pause()
    if (audio.current) URL.revokeObjectURL(audio.current.src)
    audio.current = null
  }, [r.id])

  const play = async (at: number) => {
    const line = lines[at]
    try {
      if (!audio.current) {
        const sound = await recordedSound(r.id, r.type, r.starts.length)
        if (!sound) throw new Error('Nothing is kept')
        audio.current = new Audio(URL.createObjectURL(sound))
      }
      const el = audio.current
      playerElement.current?.pause()
      el.ontimeupdate = () => {
        if (el.currentTime < line.end + AROUND) return
        el.pause()
        setPlaying(null)
      }
      el.onended = () => setPlaying(null)
      el.currentTime = Math.max(0, line.start - AROUND)
      setPlaying(at)
      setBroken(false)
      await el.play()
    } catch (error) {
      console.warn('The example could not be played:', error)
      setPlaying(null)
      setBroken(true)
    }
  }

  const keep = () => {
    const line = lines[playing ?? found.lines[0]]
    const id = useVocabulary.getState().add({ word: found.word, lang: r.language, line: line.text, start: line.start, source: { title: r.track.title, channel: r.track.channel ?? r.track.id } })
    if (!id) return
    setAdded(found.key)
    void translatePending()
    void keepClip(id, line, pieceOfRecording(r))
  }

  return (
    <div className="mt-3">
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary" onClick={keep}>{t('addToVocabulary').replace('{word}', found.word)}</button>
        {added === found.key && <a className="link text-sm" href="#vocabulary">{t('seeVocabulary')}</a>}
      </div>
      {broken && <p role="status" className="hint">{t('downloadFailed')}</p>}
      <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        {found.lines.slice(0, MOST).map((at) => (
          <li key={at} className="word-example flex items-start gap-2">
            <button type="button" className="icon-action shrink-0" aria-label={t('playFrom').replace('{time}', formatTime(lines[at].start))} onClick={() => void play(at)}>
              <Icon name="play" />
            </button>
            <span className="shrink-0 whitespace-nowrap text-sm tabular-nums opacity-70">{formatTime(lines[at].start)}</span>
            <span lang={r.language} className="min-w-0"><Example line={lines[at]} wanted={found.key} heard={playing === at && spoken?.[0] === at ? spoken[1] : null} /></span>
          </li>
        ))}
      </ul>
    </div>
  )
}
