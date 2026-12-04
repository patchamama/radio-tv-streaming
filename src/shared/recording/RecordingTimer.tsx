import { useEffect, useState } from 'react'
import { formatTime } from '../format'
import { useT } from '../i18n/prefs'
import { LIVE_LIMIT, type Recording } from './store'

/**
 * How long is being recorded. A broadcast counts with the clock, because its sound is only stored
 * every half minute; a file counts what is already saved of it.
 */
export function RecordingTimer({ recording: r }: { recording: Recording }) {
  const t = useT()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!r.track.live) return
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [r.track.live])
  const seconds = r.track.live ? Math.min(r.limit ?? LIVE_LIMIT, Math.max(r.seconds, (now - r.at) / 1000)) : r.seconds
  return (
    // Not announced by screen readers every second: it is read when looked for.
    <span role="timer" aria-live="off" aria-label={t('recordingTime')} className="recording-timer">
      {formatTime(seconds)}
    </span>
  )
}
