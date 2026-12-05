import { useEffect, useState, type ReactNode } from 'react'
import { Patience } from '../../shared/components/Patience'
import { usePrefs, useT } from '../../shared/i18n/prefs'

const MOST = 30

/** Lets the sound come later than its text by hand; what is chosen is used again next time. */
export function ExtraDelay() {
  const t = useT()
  const extra = usePrefs((s) => s.syncExtra)
  const change = (by: number) => usePrefs.setState({ syncExtra: Math.min(MOST, Math.max(0, extra + by)) })
  return (
    <span className="setting">
      <span>{t('extraDelay')}</span>
      <span className="stepper">
      <button type="button" aria-label={t('soundSooner')} title={t('soundSooner')} disabled={extra <= 0} onClick={() => change(-1)}>−</button>
      <output>{extra} s</output>
      <button type="button" aria-label={t('soundLater')} title={t('soundLater')} disabled={extra >= MOST} onClick={() => change(1)}>+</button>
      </span>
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
  if (left <= 0) return null
  const text = t('preparingSound').replace('{seconds}', String(left))
  return (
    <>
      <p className="hint">{text}</p>
      <Patience label={text} />
    </>
  )
}

/**
 * The delay there is right now. `late` is how late the sound plays, and `lead` how long before its
 * sound the last line was there; negative when it came after.
 */
export function DelayNow({ late, lead, picture, children }: { late: number | null; lead: number | null; picture?: boolean; children?: ReactNode }) {
  const t = useT()
  const text = lead === null ? null : Math.round(lead)
  return (
    <div className="sync-meter">
      {/* A held picture and its sound stay together: only the text has something to say. */}
      {!picture && <p role="status" className={late === null ? 'sync-chip' : 'sync-chip is-late'}>{late === null ? t('noDelay') : t('delayed').replace('{seconds}', String(late))}</p>}
      {text !== null && <p className={`sync-chip tabular-nums ${text < 0 ? 'is-behind' : 'is-ahead'}`}>{t(text < 0 ? 'textAfter' : 'textBefore').replace('{seconds}', String(Math.abs(text)))}</p>}
      {children}
    </div>
  )
}
