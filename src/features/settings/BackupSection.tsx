import { useRef, useState } from 'react'
import { cacheClear } from '../../shared/cache/db'
import { dataUrl, fetchJson } from '../../shared/catalog/useCatalog'
import { mergeCatalog } from '../../shared/catalog/merge-catalog'
import { useSubscriptions } from '../../shared/catalog/subscriptions'
import { useT } from '../../shared/i18n/prefs'
import { useLibrary } from '../../shared/library/store'
import type { Source } from '../../shared/types'
import { buildBackup, restoreBackup } from './backup'

function download(name: string, data: unknown) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

export function BackupSection() {
  const t = useT()
  const [credentials, setCredentials] = useState(false)
  const [message, setMessage] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const defaults = () => fetchJson<Source[]>(dataUrl('sources.json'))
  const importFile = async (file: File) => {
    try {
      // Without the default catalog (offline, first visit) repeated sources are still hidden when listed.
      const { added, skipped } = restoreBackup(JSON.parse(await file.text()), await defaults().catch(() => []))
      setMessage(`${t('imported')} ${added} ${t('importedNew')}, ${skipped} ${t('importedSkipped')}.`)
    } catch {
      setMessage(t('loadError'))
    }
  }
  const exportSources = async () => {
    download('sources.json', mergeCatalog(await defaults(), useLibrary.getState().sources, useSubscriptions.getState().repos))
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn-primary" onClick={() => picker.current?.click()}>{t('importAll')}</button>
      <input ref={picker} type="file" className="sr-only" tabIndex={-1} aria-hidden="true" aria-label={t('importAll')} accept="application/json,.json" onChange={(e) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (file) void importFile(file)
      }} />
      <button type="button" className="btn" onClick={() => download('radio-tv-streaming-backup.json', buildBackup({ credentials }))}>{t('exportAll')}</button>
      <label className="text-sm">
        <input type="checkbox" checked={credentials} onChange={(e) => setCredentials(e.target.checked)} /> {t('includeVault')}
      </label>
      <button type="button" className="btn" onClick={() => void exportSources().catch(() => setMessage(t('loadError')))}>{t('exportSources')}</button>
      <button type="button" className="btn" onClick={() => void cacheClear().then(() => setMessage(t('synced')))}>{t('clearCache')}</button>
      <p role="status" className="w-full text-sm">{message}</p>
    </div>
  )
}
