import { useState } from 'react'
import { useT } from '../i18n/prefs'
import { applyUpdate } from '../update'

export function UpdateAction({ version }: { version: string }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  return (
    <button
      type="button"
      className="ml-1 cursor-pointer rounded-full bg-amber-300 px-2.5 py-1 align-middle text-xs font-bold text-slate-900 disabled:opacity-70"
      title={`${t('updateTo')} v${version}`}
      aria-label={`Update! ${t('updateTo')} v${version}`}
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
