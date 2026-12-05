import { useT } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { isNight } from './night'

/** Said beside the version only while night mode is on. */
export function NightBadge() {
  const t = useT()
  const on = usePlayer((s) => isNight(s.track?.url))
  if (!on) return null
  return (
    <span role="status" className="ml-1 rounded-full bg-amber-300 px-2 py-0.5 text-xs font-bold text-slate-900">
      {t('nightMode')}
    </span>
  )
}
