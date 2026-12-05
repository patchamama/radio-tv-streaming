import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { normalize } from '../catalog/filter'
import { formatWhen } from '../format'
import { usePrefs, useT } from '../i18n/prefs'
import type { FeedItem, Source } from '../types'

/** How long the button stays in sight, and how long it keeps out of the way. */
const IN_SIGHT = 15_000
const AWAY = 40_000

const web = (address?: string) => (address && /^https?:\/\//i.test(address) ? address : undefined)

/** A button that comes by every now and then and opens all the headlines. */
export function AllHeadlines({ items, sources, onOpen }: { items: FeedItem[]; sources: Source[]; onOpen: (open: boolean) => void }) {
  const t = useT()
  const [away, setAway] = useState(false)
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const timer = setTimeout(() => setAway(!away), away ? AWAY : IN_SIGHT)
    return () => clearTimeout(timer)
  }, [away])
  const toggle = (next: boolean) => {
    setOpen(next)
    onOpen(next)
    if (!next) button.current?.focus()
  }
  return (
    <>
      {/* Out of the way it stays reachable: it comes back when the headlines are pointed at or it is focused. */}
      <button ref={button} type="button" className={`btn-primary all-headlines${away ? ' is-away' : ''}`} aria-haspopup="dialog" onClick={() => toggle(true)}>{t('allHeadlines')}</button>
      {open && createPortal(<Reader items={items} sources={sources} onClose={() => toggle(false)} />, document.body)}
    </>
  )
}

function Reader({ items, sources, onClose }: { items: FeedItem[]; sources: Source[]; onClose: () => void }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const [query, setQuery] = useState('')
  const [unfolded, setUnfolded] = useState<string | null>(null)
  const box = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const dialog = box.current!
    // Where the browser has them, a modal dialog keeps the focus inside.
    if (dialog.showModal) dialog.showModal()
    else dialog.setAttribute('open', '')
    return () => dialog.close?.()
  }, [])
  const wanted = normalize(query)
  const found = items.filter((i) => !wanted || normalize(`${i.title} ${i.summary}`).includes(wanted))
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      return onClose()
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const headlines = [...list.current!.querySelectorAll<HTMLButtonElement>('.headline')]
    const at = headlines.indexOf(document.activeElement as HTMLButtonElement)
    const next = headlines[at < 0 ? 0 : at + (e.key === 'ArrowDown' ? 1 : -1)]
    if (!next) return
    e.preventDefault()
    next.focus()
  }
  return (
    <dialog ref={box} className="headlines-modal" aria-label={t('allHeadlines')} onKeyDown={keys} onCancel={onClose} onClick={(e) => e.target === box.current && onClose()}>
      <div className="headlines-box">
        <header className="flex items-center gap-2">
          <h2 className="min-w-0 flex-1 text-lg font-semibold">{t('allHeadlines')} ({found.length})</h2>
          <button type="button" className="icon-action shrink-0" aria-label={t('close')} title={t('close')} onClick={onClose}>✕</button>
        </header>
        <input type="search" className="field w-full" aria-label={t('search')} placeholder={t('search')} value={query} onChange={(e) => setQuery(e.target.value)} />
        <ol ref={list} className="headlines-list">
          {found.map((i) => {
            const shown = unfolded === i.id
            const source = sources.find((s) => s.id === i.sourceId)?.name
            return (
              <li key={i.id}>
                <button type="button" className="headline" aria-expanded={shown} onClick={() => setUnfolded(shown ? null : i.id)}>
                  <span className="font-medium">{i.title}</span>{' '}
                  <span className="block text-xs opacity-70">{[source, formatWhen(i.date, lang)].filter(Boolean).join(', ')}</span>
                </button>
                {shown && (
                  <div className="headline-more">
                    {web(i.image) && <img src={web(i.image)} alt="" loading="lazy" referrerPolicy="no-referrer" />}
                    <p className="text-sm">{i.summary || t('noSummary')}</p>
                    {web(i.link) && <a className="btn-primary self-start" href={web(i.link)} target="_blank" rel="noreferrer">{t('openNews')}</a>}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </dialog>
  )
}
