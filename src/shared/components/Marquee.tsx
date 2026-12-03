import { useLayoutEffect, useRef, useState } from 'react'

/** A one-line text that slides back and forth only when it does not fit. It stops on hover, focus or reduced motion. */
export function Marquee({ text, className = '' }: { text: string; className?: string }) {
  const outer = useRef<HTMLSpanElement>(null)
  const inner = useRef<HTMLSpanElement>(null)
  const [shift, setShift] = useState(0)

  useLayoutEffect(() => {
    const measure = () => setShift(Math.max(0, (inner.current?.scrollWidth ?? 0) - (outer.current?.clientWidth ?? 0)))
    measure()
    if (typeof ResizeObserver === 'undefined' || !outer.current) return
    const observer = new ResizeObserver(measure)
    observer.observe(outer.current)
    return () => observer.disconnect()
  }, [text])

  return (
    <span ref={outer} className={`marquee ${className}`} title={shift ? text : undefined}>
      <span ref={inner} className={shift ? 'marquee-text marquee-moving' : 'marquee-text'}
        style={shift ? ({ '--shift': `-${shift}px`, animationDuration: `${Math.max(6, shift / 25)}s` } as React.CSSProperties) : undefined}>
        {text}
      </span>
    </span>
  )
}
