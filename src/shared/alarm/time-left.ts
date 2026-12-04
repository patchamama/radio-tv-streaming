import { useEffect, useState } from 'react'
import { useT } from '../i18n/prefs'

/** The time, looked at again often enough for a countdown in minutes. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(timer)
  }, [])
  return now
}

/** "(in 2 h 25 min)" for the moment given; nothing without one. */
export function useTimeLeft() {
  const t = useT()
  const now = useNow()
  return (at: number | null) => {
    if (at === null) return ''
    const minutes = Math.max(1, Math.ceil((at - now) / 60_000))
    const hours = Math.floor(minutes / 60)
    return ` (${t('timeLeft')} ${hours ? `${hours} h ` : ''}${minutes % 60} min)`
  }
}
