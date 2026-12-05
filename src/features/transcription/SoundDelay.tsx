import { useEffect, useState } from 'react'
import { usePrefs, useT } from '../../shared/i18n/prefs'

const MOST = 30

/** Lets the sound come later than its text by hand; what is chosen is used again next time. */
export function ExtraDelay() {
  const t = useT()
  const extra = usePrefs((s) => s.syncExtra)
  const change = (by: number) => usePrefs.setState({ syncExtra: Math.min(MOST, Math.max(0, extra + by)) })
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <button type="button" className="btn" aria-label={t('soundSooner')} title={t('soundSooner')} disabled={extra <= 0} onClick={() => change(-1)}>−</button>
      <span>{t('extraDelay').replace('{seconds}', String(extra))}</span>
      <button type="button" className="btn" aria-label={t('soundLater')} title={t('soundLater')} disabled={extra >= MOST} onClick={() => change(1)}>+</button>
    </span>
  )
}

/** Counts down the silence a delayed broadcast starts with. */
export function SoundStartsIn({ seconds }: { seconds: number }) {
  const t = useT()
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    const timer = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000)
    return () => clearInterval(timer)
  }, [])
  return left > 0 ? <p className="text-sm font-semibold">{t('preparingSound').replace('{seconds}', String(left))}</p> : null
}

/**
 * The delay there is right now. `late` is how late the sound plays, and `lead` how long before its
 * sound the last line was there; negative when it came after.
 */
export function DelayNow({ late, lead }: { late: number | null; lead: number | null }) {
  const t = useT()
  const text = lead === null ? null : Math.round(lead)
  return (
    <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold">
      <p role="status">{late === null ? t('noDelay') : t('delayed').replace('{seconds}', String(late))}</p>
      {text !== null && <p className="tabular-nums">{t(text < 0 ? 'textAfter' : 'textBefore').replace('{seconds}', String(Math.abs(text)))}</p>}
    </div>
  )
}
