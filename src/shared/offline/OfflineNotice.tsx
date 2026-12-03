import { useSyncExternalStore } from 'react'
import { useT } from '../i18n/prefs'

const subscribe = (fn: () => void) => {
  window.addEventListener('online', fn)
  window.addEventListener('offline', fn)
  return () => {
    window.removeEventListener('online', fn)
    window.removeEventListener('offline', fn)
  }
}

export function OfflineNotice() {
  const t = useT()
  const online = useSyncExternalStore(subscribe, () => navigator.onLine)
  return online ? null : <p role="status" className="bg-amber-200 px-4 py-2 text-center text-sm text-amber-950">{t('offline')}</p>
}
