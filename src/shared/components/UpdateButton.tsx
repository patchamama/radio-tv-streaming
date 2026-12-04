import { useEffect, useState } from 'react'
import { useT } from '../i18n/prefs'
import { applyUpdate, isNewer, publishedVersion } from '../update'

const EVERY = 15 * 60_000

/** Appears beside the version when a later one has been published. */
export function UpdateButton() {
  const t = useT()
  const [next, setNext] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    const check = async () => {
      const version = await publishedVersion()
      if (alive && version) setNext(isNewer(version, __APP_VERSION__) ? version : null)
    }
    const visible = () => document.visibilityState === 'visible' && void check()
    void check()
    const timer = setInterval(() => void check(), EVERY)
    document.addEventListener('visibilitychange', visible)
    return () => {
      alive = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [])

  if (!next) return null
  return (
    <button
      type="button"
      className="ml-1 cursor-pointer rounded-full bg-amber-300 px-2.5 py-1 align-middle text-xs font-bold text-slate-900 disabled:opacity-70"
      title={`${t('updateTo')} v${next}`}
      aria-label={`Update! ${t('updateTo')} v${next}`}
      disabled={busy}
      onClick={() => {
        setBusy(true)
        void applyUpdate()
      }}
    >
      Update!
    </button>
  )
}
