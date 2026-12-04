import { useEffect, useLayoutEffect, type RefObject } from 'react'

const drop = () => document.documentElement.style.removeProperty('--player-room')

/** Publishes how tall the player is, so that the page can leave that much room under its content. */
export function useRoom(player: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = player.current
    if (!el) {
      drop()
      return
    }
    // The value is replaced, never taken away in between: a shorter page, even for an instant, jumps up.
    const measure = () => document.documentElement.style.setProperty('--player-room', `${el.offsetHeight}px`)
    measure()
    const sizes = window.ResizeObserver && new ResizeObserver(measure)
    sizes?.observe(el)
    return () => sizes?.disconnect()
  })
  useEffect(() => () => void drop(), [])
}
