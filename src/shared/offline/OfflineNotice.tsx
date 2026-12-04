import { useEffect } from 'react'
import { useT } from '../i18n/prefs'
import { useOnline, watchConnection } from './online'

/** A message that stays on screen for as long as there is no internet. */
export function OfflineNotice() {
  const t = useT()
  const online = useOnline((s) => s.online)
  useEffect(() => watchConnection(), [])
  if (online) return null
  return (
    <div role="status" aria-label={t('connection')} className="toast">
      <span>{t('offline')}</span>
      <a className="font-semibold underline" href="#offline">{t('openSaved')}</a>
    </div>
  )
}
