import { useEffect, useRef } from 'react'

const DISTANCE = 70
/** Phones use the borders of the screen for their own back and forward gestures. */
const EDGE = 24
const TIME = 700

/** Controls and areas where a sideways movement already means something. */
function claimed(target: EventTarget | null) {
  if (!(target instanceof Element)) return true
  if (target.closest('input, textarea, select, audio, video, [role=slider], [role=separator], dialog')) return true
  for (let el: Element | null = target; el; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true
  }
  return false
}

/** Calls back with 1 for a swipe to the left (what comes next) and -1 for one to the right. */
export function useSwipe<T extends HTMLElement>(onSwipe: (step: 1 | -1) => void) {
  const ref = useRef<T>(null)
  const handler = useRef(onSwipe)
  useEffect(() => {
    handler.current = onSwipe
  })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let start: { x: number; y: number; at: number } | null = null
    const down = (e: TouchEvent) => {
      const touch = e.touches[0]
      const usable = e.touches.length === 1 && touch.clientX > EDGE && touch.clientX < window.innerWidth - EDGE && !claimed(e.target)
      start = usable ? { x: touch.clientX, y: touch.clientY, at: Date.now() } : null
    }
    const up = (e: TouchEvent) => {
      if (!start) return
      const dx = e.changedTouches[0].clientX - start.x
      const dy = e.changedTouches[0].clientY - start.y
      const quick = Date.now() - start.at < TIME
      start = null
      if (quick && Math.abs(dx) >= DISTANCE && Math.abs(dx) > 2 * Math.abs(dy)) handler.current(dx < 0 ? 1 : -1)
    }
    const cancel = () => (start = null)
    el.addEventListener('touchstart', down, { passive: true })
    el.addEventListener('touchend', up, { passive: true })
    el.addEventListener('touchcancel', cancel, { passive: true })
    return () => {
      el.removeEventListener('touchstart', down)
      el.removeEventListener('touchend', up)
      el.removeEventListener('touchcancel', cancel)
    }
  }, [])
  return ref
}
