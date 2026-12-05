import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useCatalog } from '../catalog/useCatalog'
import { useFeeds } from '../feeds/useFeeds'
import { usePrefs, useT } from '../i18n/prefs'
import type { FeedItem, Track } from '../types'
import { AllHeadlines } from './AllHeadlines'
import { Icon } from './Icon'

/** Pixels per second of each choice. */
const SPEED = { slow: 30, normal: 55, fast: 95 } as const
const HEADLINES = 16
const CHARACTER = 7.5

/** The latest headlines on two moving lines, in the language of what is playing. */
export function NewsTicker({ track }: { track: Track }) {
  return usePrefs((s) => s.ticker) ? <Headlines track={track} /> : null
}

function Headlines({ track }: { track: Track }) {
  const t = useT()
  const chosen = usePrefs((s) => s.edition)
  const speed = SPEED[usePrefs((s) => s.tickerSpeed)]
  const [paused, setPaused] = useState(false)
  const [reading, setReading] = useState(false)
  const [note, setNote] = useState<Note | null>(null)
  const [opened, setOpened] = useState<(FeedItem & Place) | null>(null)
  /** What the last press came from: a finger cannot rest above a headline, so its first touch only shows it. */
  const pointer = useRef('')
  const show: Show = {
    pressed: (type) => (pointer.current = type),
    hover: (item, e) => setNote(item && e ? { title: item.title, ...placeOf(e) } : null),
    click: (item, e) => {
      if (pointer.current !== 'touch') return
      pointer.current = ''
      e.preventDefault()
      setOpened({ ...item, ...placeOf(e) })
    },
  }
  const catalog = useCatalog().data ?? []
  const edition = catalog.find((s) => s.url === track.url || s.id === track.id)?.edition ?? (chosen || 'de')
  const { items } = useFeeds(catalog.filter((s) => s.kind === 'news' && s.edition === edition))
  const all = [...new Map(items.map((i) => [i.title, i])).values()]
  const latest = all.slice(0, HEADLINES)
  if (!latest.length) return null
  const lines = [latest.filter((_, n) => n % 2 === 0), latest.filter((_, n) => n % 2 === 1)].filter((line) => line.length)
  return (
    <div role="group" aria-label={t('headlines')} className={`ticker relative flex w-full items-center gap-2${paused || opened || reading ? ' ticker-paused' : ''}`}>
      <div className="min-w-0 flex-1 text-sm">
        {lines.map((line, n) => (
          <Line key={n} show={show} items={line} first={n * 2} seconds={(Math.max(60, line.reduce((sum, i) => sum + i.title.length + 4, 0)) * CHARACTER) / speed} />
        ))}
      </div>
      <button type="button" className="btn ticker-pause shrink-0" aria-pressed={paused} aria-label={t('pauseHeadlines')} title={t('pauseHeadlines')} onClick={() => setPaused(!paused)}>
        <Icon name={paused ? 'play' : 'pause'} />
      </button>
      <AllHeadlines items={all} sources={catalog} onOpen={setReading} />
      {note && !opened && createPortal(<p role="tooltip" className="ticker-note" style={place(note)}>{note.title}</p>, document.body)}
      {opened && createPortal(
        <div role="dialog" aria-label={t('headlines')} className="ticker-window-note" style={place(opened)}>
          <a href={address(opened)} target="_blank" rel="noreferrer" onClick={() => setOpened(null)}>{opened.title}</a>
          <button type="button" className="icon-action shrink-0" aria-label={t('close')} onClick={() => setOpened(null)}>✕</button>
        </div>,
        document.body,
      )}
    </div>
  )
}

interface Place {
  x: number
  y: number
}
type Note = Place & { title: string }
interface Show {
  pressed: (pointerType: string) => void
  hover: (item: FeedItem | null, e?: MouseEvent) => void
  click: (item: FeedItem, e: MouseEvent) => void
}

const placeOf = (e: MouseEvent): Place => ({ x: e.clientX, y: e.clientY })
/** Above the pointer, or below it near the top of the screen, and never beyond its sides. */
const place = ({ x, y }: Place) => {
  const half = Math.min(170, window.innerWidth / 2 - 8)
  const below = y < 110
  return { left: Math.min(Math.max(x, half + 8), window.innerWidth - half - 8), top: below ? y + 22 : y - 14, transform: `translate(-50%, ${below ? '0' : '-100%'})`, width: 'max-content', maxWidth: half * 2 }
}
const address = (item: FeedItem) => (/^https?:\/\//i.test(item.link) ? item.link : undefined)

/** Looks that headlines take in turn, so one is told from the next. */
const TONES = 5

function Line({ items, first, seconds, show }: { items: FeedItem[]; first: number; seconds: number; show: Show }) {
  const list = (copy: boolean) => (
    // The second copy only closes the loop: it is hidden from keyboards and screen readers.
    <ul className={`ticker-list${copy ? ' ticker-copy' : ''}`} aria-hidden={copy || undefined}>
      {items.map((i, n) => (
        <li key={i.id} className={`tone-${(first + n) % TONES}`}>
          <a href={address(i)} target="_blank" rel="noreferrer" tabIndex={copy ? -1 : undefined}
            onPointerDown={(e) => show.pressed(e.pointerType)}
            onPointerOver={(e) => e.pointerType === 'mouse' && show.hover(i, e.nativeEvent)}
            onPointerMove={(e) => e.pointerType === 'mouse' && show.hover(i, e.nativeEvent)}
            onPointerOut={() => show.hover(null)}
            onClick={(e) => show.click(i, e.nativeEvent)}>{i.title}</a>
        </li>
      ))}
    </ul>
  )
  return (
    <div className="ticker-window">
      <div className="ticker-strip" style={{ animationDuration: `${seconds}s` }}>
        {list(false)}
        {list(true)}
      </div>
    </div>
  )
}
