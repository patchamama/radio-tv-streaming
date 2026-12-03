import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '../i18n/prefs'

/** One line that scrolls sideways, with an arrow on each side that still hides options. */
export function ScrollRow({ children, current, className = '' }: { children: ReactNode; current?: string; className?: string }) {
  const t = useT()
  const track = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState({ left: false, right: false })

  const measure = useCallback(() => {
    const el = track.current
    if (!el) return
    const left = el.scrollLeft > 2
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }))
  }, [])

  useEffect(() => {
    measure()
    if (typeof ResizeObserver === 'undefined' || !track.current) return
    const observer = new ResizeObserver(measure)
    observer.observe(track.current)
    for (const child of track.current.children) observer.observe(child)
    return () => observer.disconnect()
  })

  // Keep the chosen option in view.
  useEffect(() => {
    track.current?.querySelector('[aria-current=page], [aria-checked=true]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [current])

  const arrow = (side: 'left' | 'right') =>
    more[side] && (
      <button type="button" className={`scroll-arrow ${side === 'left' ? 'left-0' : 'right-0'}`} aria-label={t(`more.${side}`)} title={t(`more.${side}`)}
        onClick={() => track.current?.scrollBy({ left: (side === 'left' ? -0.7 : 0.7) * track.current.clientWidth, behavior: 'smooth' })}>
        {side === 'left' ? '‹' : '›'}
      </button>
    )

  return (
    <div className={`relative min-w-0 ${className}`}>
      {arrow('left')}
      <div ref={track} className="scroll-track" onScroll={measure}>{children}</div>
      {arrow('right')}
    </div>
  )
}
