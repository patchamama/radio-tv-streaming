import { useEffect, useRef, useState } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { reserveLevel, type ReserveLevel } from './health'

const LOOK = 500
/** The bar is full with this many seconds. */
const FULL = 15
const WORDS = { good: 'reserveGood', low: 'reserveLow', out: 'reserveOut' } as const

/** How much text is ready ahead of what sounds, in colours. `read` answers null while there is nothing to tell. */
export function Reserve({ read, onOut }: { read: () => number | null; onOut: () => void }) {
  const t = useT()
  const [seconds, setSeconds] = useState<number | null>(null)
  const was = useRef<ReserveLevel>(null)
  const told = useRef({ read, onOut })
  useEffect(() => {
    told.current = { read, onOut }
  })
  useEffect(() => {
    const timer = setInterval(() => {
      const value = told.current.read()
      setSeconds(value === null ? null : Math.max(0, Math.floor(value)))
      if (value === null) return
      const level = reserveLevel(value)
      if (level === 'out' && was.current && was.current !== 'out') told.current.onOut()
      was.current = level
    }, LOOK)
    return () => clearInterval(timer)
  }, [])
  if (seconds === null) return null
  const level = reserveLevel(seconds)
  return (
    <p className={`sync-chip reserve is-${level} tabular-nums`}>
      <span>{t(WORDS[level]).replace('{seconds}', String(seconds))}</span>
      <span className="reserve-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (seconds / FULL) * 100)}%` }} /></span>
    </p>
  )
}
