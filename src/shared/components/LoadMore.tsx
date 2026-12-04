import { useEffect, useRef } from 'react'
import { useT } from '../i18n/prefs'

/** How far before the end of the screen the next cards are asked for. */
const AHEAD = '600px'

/** The end of a list that has more: reaching it brings the next cards. The button remains for keyboards and old browsers. */
export function LoadMore({ onMore, busy = false }: { onMore: () => void; busy?: boolean }) {
  const t = useT()
  const mark = useRef<HTMLButtonElement>(null)
  // Watched again after every change: if the end is still in sight, more follows.
  useEffect(() => {
    if (busy || !mark.current || typeof IntersectionObserver === 'undefined') return
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        watch.disconnect()
        onMore()
      },
      { rootMargin: `0px 0px ${AHEAD} 0px` },
    )
    watch.observe(mark.current)
    return () => watch.disconnect()
  })
  return (
    <button ref={mark} type="button" className="btn mt-4" disabled={busy} onClick={onMore}>
      {t('more')}
    </button>
  )
}
