import { useEffect, useRef } from 'react'
import type { Gesture } from './store'

const DISTANCE = 70
/** Phones use the borders of the screen for their own back and forward gestures. */
const EDGE = 24
const TIME = 700
/** Two taps this close in time and place are a double tap. */
const DOUBLE = 350
const NEAR = 30
const STILL = 12

/** Controls and areas where a sideways movement already means something. */
function claimed(target: EventTarget | null) {
  if (!(target instanceof Element)) return true
  if (target.closest('input, textarea, select, audio, video, [role=slider], [role=separator], dialog')) return true
  for (let el: Element | null = target; el; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true
  }
  return false
}

/** A double tap on something that already answers a tap belongs to it. */
const pressable = (target: EventTarget | null) => target instanceof Element && !!target.closest('a, button, label, summary, iframe, [role=button]')

/** Reports sideways swipes and double taps (or double clicks) made on the element. */
export function useGestureEvents<T extends HTMLElement>(onGesture: (gesture: Gesture, area: T, touched: Element | null) => void) {
  const ref = useRef<T>(null)
  const handler = useRef(onGesture)
  useEffect(() => {
    handler.current = onGesture
  })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let start: { x: number; y: number; at: number } | null = null
    let last: { x: number; y: number; at: number } | null = null
    let touched = 0
    const down = (e: TouchEvent) => {
      const touch = e.touches[0]
      const usable = e.touches.length === 1 && !claimed(e.target)
      start = usable ? { x: touch.clientX, y: touch.clientY, at: Date.now() } : null
    }
    const up = (e: TouchEvent) => {
      touched = Date.now()
      if (!start) return
      const { clientX: x, clientY: y } = e.changedTouches[0]
      const dx = x - start.x
      const dy = y - start.y
      const quick = touched - start.at < TIME
      const edge = start.x <= EDGE || start.x >= window.innerWidth - EDGE
      start = null
      if (Math.abs(dx) < STILL && Math.abs(dy) < STILL) {
        if (pressable(e.target)) return void (last = null)
        const twice = last && touched - last.at < DOUBLE && Math.abs(x - last.x) < NEAR && Math.abs(y - last.y) < NEAR
        last = twice ? null : { x, y, at: touched }
        if (twice) handler.current('doubleTap', el, e.target as Element)
        return
      }
      last = null
      if (!edge && quick && Math.abs(dx) >= DISTANCE && Math.abs(dx) > 2 * Math.abs(dy)) handler.current(dx < 0 ? 'swipeLeft' : 'swipeRight', el, null)
    }
    const cancel = () => (start = null)
    const click = (e: MouseEvent) => {
      // Touch screens also send a double click: that one was already counted.
      if (Date.now() - touched < 800 || claimed(e.target) || pressable(e.target)) return
      window.getSelection?.()?.removeAllRanges()
      handler.current('doubleTap', el, e.target as Element)
    }
    el.addEventListener('touchstart', down, { passive: true })
    el.addEventListener('touchend', up, { passive: true })
    el.addEventListener('touchcancel', cancel, { passive: true })
    el.addEventListener('dblclick', click)
    return () => {
      el.removeEventListener('touchstart', down)
      el.removeEventListener('touchend', up)
      el.removeEventListener('touchcancel', cancel)
      el.removeEventListener('dblclick', click)
    }
  }, [])
  return ref
}
