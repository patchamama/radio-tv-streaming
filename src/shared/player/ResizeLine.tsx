import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { usePrefs, useT } from '../i18n/prefs'
import type { PlayerPosition } from './layout'

const STEP = 24

/** The line between the player and the cards. Moving it changes the room of the player. */
export function ResizeLine({ position }: { position: PlayerPosition }) {
  const t = useT()
  const sizes = usePrefs((s) => s.playerSizes)
  const dragging = useRef(false)
  const side = position === 'left' || position === 'right'

  const resize = (value: number) => {
    const [least, most] = side ? [240, window.innerWidth * 0.7] : [120, window.innerHeight * 0.85]
    const size = Math.round(Math.min(most, Math.max(least, value)))
    usePrefs.setState((s) => ({ playerSizes: { ...s.playerSizes, [side ? 'w' : 'h']: size } }))
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return
    const top = e.currentTarget.parentElement!.getBoundingClientRect().top
    resize({ right: window.innerWidth - e.clientX, left: e.clientX, bottom: window.innerHeight - e.clientY, top: e.clientY - top }[position])
  }
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const grow = { right: 'ArrowLeft', left: 'ArrowRight', bottom: 'ArrowUp', top: 'ArrowDown' }[position]
    const shrink = { right: 'ArrowRight', left: 'ArrowLeft', bottom: 'ArrowDown', top: 'ArrowUp' }[position]
    if (e.key !== grow && e.key !== shrink) return
    e.preventDefault()
    const panel = e.currentTarget.parentElement!.getBoundingClientRect()
    const now = (side ? sizes.w || panel.width : sizes.h || panel.height) || (side ? 320 : 256)
    resize(now + (e.key === grow ? STEP : -STEP))
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={t('resizePlayer')}
      aria-orientation={side ? 'vertical' : 'horizontal'}
      aria-valuenow={(side ? sizes.w : sizes.h) ?? (side ? 320 : 256)}
      className={`resize-line resize-${position}`}
      onPointerDown={(e) => {
        e.preventDefault()
        dragging.current = true
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }}
      onPointerMove={move}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      onKeyDown={key}
    />
  )
}
