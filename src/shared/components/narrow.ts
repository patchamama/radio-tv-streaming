import { createContext, useLayoutEffect, useState, type RefObject } from 'react'

/** Below this the name and the full menu do not fit side by side, and the menu is laid out as on a phone. */
const NARROW = 1024

/** Set inside a part of the page that has no more room than a phone, whatever the size of the screen. */
export const NarrowContext = createContext(false)

/** Whether the element has that little room: beside a wide player the screen is large and the page is not. */
export function useNarrow(ref: RefObject<HTMLElement | null>) {
  const [narrow, setNarrow] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !window.ResizeObserver) return
    // Nothing to say about an element that is not shown.
    const measure = () => setNarrow(el.clientWidth > 0 && el.clientWidth < NARROW)
    measure()
    const sizes = new ResizeObserver(measure)
    sizes.observe(el)
    return () => sizes.disconnect()
  }, [ref])
  return narrow
}
