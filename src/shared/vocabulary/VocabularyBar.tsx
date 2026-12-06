import { useEffect, useRef, useState, type RefObject, type ReactNode } from 'react'
import { useT } from '../i18n/prefs'
import type { Line } from '../speech/session'
import type { Track } from '../types'
import { keepClip, pieceFor, type Piece } from './clips'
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
  /** More buttons of the transcript, beside the vocabulary one. */
  children?: ReactNode
}

/** Turns the vocabulary mode on, and keeps what is then touched or selected in the transcript. */
export function VocabularyBar({ list, lines, language, track, take, children }: Props) {
  const t = useT()
  const on = usePicking((s) => s.on)
  const [selected, setSelected] = useState<{ word: string; line: Line; at: { top: number; left: number } } | null>(null)
  const [last, setLast] = useState<string | null>(null)
  const entry = useVocabulary((s) => (last ? s.words[last] : undefined))
  const percent = useTranslating((s) => s.percent)
  const source = take ?? pieceFor(track)
  const latest = useRef({ lines, language, track, take: source })
  useEffect(() => {
    latest.current = { lines, language, track, take: source }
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
    /** Set when a selection was kept on release: the click that follows belongs to it. */
    let taken = false
    const down = () => {
      taken = false
    }
    /** A selection made with the mouse is finished when the button is let go: it is kept there and then. */
    const up = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const found = chosen()
      if (!found) return
      taken = true
      kept.current(found.word, found.line)
      window.getSelection()?.removeAllRanges()
    }
    const click = (e: MouseEvent) => {
      if (taken || window.getSelection()?.toString().trim()) return
      const word = (e.target as Element).closest?.('[data-word]')
      const line = word && lineOf(word)
      if (word && line) kept.current(word.textContent ?? '', line)
    }
    /** What is selected in this transcript, if it is short enough to be vocabulary. */
    function chosen() {
      const selection = window.getSelection()
      const line = lineOf(selection?.anchorNode ?? null)
      // A drag that wandered off its line took in whatever lay on the way.
      const word = line && lineOf(selection!.focusNode) === line && cleanWord(selection!.toString())
      if (!line || !word || word.length > LONGEST) return null
      const box = selection!.getRangeAt(0).getBoundingClientRect?.()
      return { word, line, at: { top: (box?.bottom ?? 0) + 12, left: box?.left ?? 0 } }
    }
    const select = () => {
      // A selection lost by touching the button that adds it must not take the button away.
      if (lineOf(window.getSelection()?.anchorNode ?? null)) setSelected(chosen())
    }
    document.addEventListener('pointerdown', down)
    document.addEventListener('pointerup', up)
    document.addEventListener('click', click)
    document.addEventListener('selectionchange', select)
    return () => {
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('pointerup', up)
      document.removeEventListener('click', click)
      document.removeEventListener('selectionchange', select)
    }
  }, [on, list])

  return (
    <div className="vocabulary-bar">
      <button type="button" className="btn" aria-pressed={on} onClick={() => usePicking.setState({ on: !on })}>{t('vocabulary')}</button>
      {children}
      {/* Next to the selection, where it cannot be missed; clear of the edges of the screen. */}
      {on && selected && (
        <button type="button" className="btn-primary vocabulary-float" style={{ top: Math.max(8, Math.min(selected.at.top, window.innerHeight - 60)), left: Math.max(8, Math.min(selected.at.left, window.innerWidth - 220)) }} onPointerDown={(e) => e.preventDefault()} onClick={() => {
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
