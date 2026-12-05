import { useEffect, useRef, useState, type RefObject } from 'react'
import { useT } from '../i18n/prefs'
import type { Line } from '../speech/session'
import type { Track } from '../types'
import { keepClip, pieceHeard, type Piece } from './clips'
import { usePicking, useVocabulary } from './store'
import { translatePending, useTranslating } from './translate'
import { cleanWord } from './words'

/** Longer selections are sentences, not vocabulary. */
const LONGEST = 80

interface Props {
  /** The list of lines of the transcript, one item for each of `lines`. */
  list: RefObject<HTMLOListElement | null>
  lines: Line[]
  language: string
  track: Track
  /** Where the sound of a line is taken from; as just heard, if not said. */
  take?: (line: Line) => Promise<Piece | null>
}

/** Turns the vocabulary mode on, and keeps what is then touched or selected in the transcript. */
export function VocabularyBar({ list, lines, language, track, take = pieceHeard }: Props) {
  const t = useT()
  const on = usePicking((s) => s.on)
  const [selected, setSelected] = useState<{ word: string; line: Line } | null>(null)
  const [last, setLast] = useState<string | null>(null)
  const entry = useVocabulary((s) => (last ? s.words[last] : undefined))
  const percent = useTranslating((s) => s.percent)
  const latest = useRef({ lines, language, track, take })
  useEffect(() => {
    latest.current = { lines, language, track, take }
  })

  const keep = (word: string, line: Line) => {
    const { language, track, take } = latest.current
    const web = /^https?:/i.test(track.url) && !track.url.includes('.invalid/')
    const id = useVocabulary.getState().add({ word, lang: language, line: line.text, start: line.start, source: { title: track.title, channel: track.channel ?? track.id, ...(web && { url: track.page && typeof track.page === 'string' ? track.page : track.url }) } })
    if (!id) return
    setLast(id)
    setSelected(null)
    void translatePending()
    void keepClip(id, line, take)
  }
  const kept = useRef(keep)
  useEffect(() => {
    kept.current = keep
  })

  useEffect(() => {
    if (!on) return
    /** The line of the transcript a node is in. */
    const lineOf = (node: Node | null) => {
      const box = list.current
      const element = node instanceof Element ? node : node?.parentElement
      const item = element?.closest('li')
      return box && item && item.parentElement === box ? latest.current.lines[Array.prototype.indexOf.call(box.children, item)] : undefined
    }
    const click = (e: MouseEvent) => {
      if (window.getSelection()?.toString().trim()) return
      const word = (e.target as Element).closest?.('[data-word]')
      const line = word && lineOf(word)
      if (word && line) kept.current(word.textContent ?? '', line)
    }
    const select = () => {
      const selection = window.getSelection()
      const line = lineOf(selection?.anchorNode ?? null)
      // A selection lost by touching the button that adds it must not take the button away.
      if (!line) return
      const word = cleanWord(selection!.toString())
      setSelected(word && word.length <= LONGEST ? { word, line } : null)
    }
    document.addEventListener('click', click)
    document.addEventListener('selectionchange', select)
    return () => {
      document.removeEventListener('click', click)
      document.removeEventListener('selectionchange', select)
    }
  }, [on, list])

  return (
    <div className="vocabulary-bar">
      <button type="button" className="btn" aria-pressed={on} onClick={() => usePicking.setState({ on: !on })}>{t('vocabulary')}</button>
      {on && selected && (
        <button type="button" className="btn-primary" onPointerDown={(e) => e.preventDefault()} onClick={() => {
          keep(selected.word, selected.line)
          window.getSelection()?.removeAllRanges()
        }}>{t('addSelected').replace('{word}', selected.word)}</button>
      )}
      {on && !entry && !selected && <span className="text-sm opacity-70">{t('pickHint')}</span>}
      {on && entry && !entry.deleted && (
        <span role="status" className="flex flex-wrap items-center gap-2 text-sm">
          <span>{entry.word} → {entry.translation ?? (entry.state === 'failed' ? t('translationMissing') : percent !== null ? `${t('loadingTranslator')} ${percent}%` : '…')}</span>
          <a className="link" href="#vocabulary">{t('seeVocabulary')}</a>
        </span>
      )}
    </div>
  )
}
