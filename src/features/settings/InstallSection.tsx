import { useSyncExternalStore } from 'react'
import { useT } from '../../shared/i18n/prefs'

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>
}

let pending: InstallPrompt | null = null
const listeners = new Set<() => void>()
const set = (value: InstallPrompt | null) => {
  pending = value
  listeners.forEach((l) => l())
}

// The browser offers installation once, early: keep the offer until the user asks for it.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    set(e as InstallPrompt)
  })
  window.addEventListener('appinstalled', () => set(null))
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export function InstallSection() {
  const t = useT()
  const offer = useSyncExternalStore(subscribe, () => pending, () => null)
  if (window.matchMedia?.('(display-mode: standalone)').matches) return <p className="text-sm">{t('installed')}</p>
  return (
    <div className="space-y-2 text-sm">
      {offer && (
        <button type="button" className="btn-primary" onClick={() => void offer.prompt().then(() => set(null))}>{t('install')}</button>
      )}
      <p>{t('installAndroid')}</p>
      <p>{t('installIos')}</p>
    </div>
  )
}
