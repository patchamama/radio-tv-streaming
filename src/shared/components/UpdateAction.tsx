import { useState } from 'react'
import { useT } from '../i18n/prefs'
import { Icon } from './Icon'
import { applyUpdate, useInstalled } from '../update'

export function UpdateAction({ version }: { version: string }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const waiting = useInstalled((s) => s.ready)
  return (
    <button
      type="button"
      className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-full bg-amber-300 px-2.5 py-1 align-middle text-xs font-bold text-slate-900 disabled:opacity-70"
      title={`${t('updateTo')} v${version}`}
      aria-label={`Update! ${t('updateTo')} v${version}`}
      disabled={busy}
      onClick={() => {
        setBusy(true)
        void applyUpdate()
      }}
    >
      {busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="update" size={16} />}
      v{version}
      {waiting && <span>{t('updateWhenStopped')}</span>}
    </button>
  )
}
