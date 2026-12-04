import { useState, useSyncExternalStore } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { isOtherIosBrowser, OpenInSafari } from './OpenInSafari'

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

type Device = 'ios' | 'android' | 'desktop'

function device(): Device {
  const agent = navigator.userAgent
  // iPadOS presents itself as a Mac, but it is the only "Mac" with a touch screen.
  if (/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) return 'ios'
  return /Android/.test(agent) ? 'android' : 'desktop'
}

export function InstallSection() {
  const t = useT()
  const offer = useSyncExternalStore(subscribe, () => pending, () => null)
  const [help, setHelp] = useState(false)
  if (window.matchMedia?.('(display-mode: standalone)').matches) return <p className="text-sm">{t('installed')}</p>
  const kind = device()
  return (
    <div className="space-y-2 text-sm">
      <button
        type="button"
        className="btn-primary"
        aria-expanded={offer ? undefined : help}
        // Android and desktop browsers may offer a system dialog; Apple only allows adding it by hand.
        onClick={() => (offer ? void offer.prompt().then(() => set(null)) : setHelp(!help))}
      >
        {t('install')}
      </button>
      {kind === 'ios' && isOtherIosBrowser(navigator.userAgent) && <OpenInSafari />}
      {help && !offer && (
        <ol className="list-decimal space-y-1 pl-5">
          {([1, 2, 3] as const).map((n) => <li key={n}>{t(`install.${kind}.${n}`)}</li>)}
        </ol>
      )}
    </div>
  )
}
