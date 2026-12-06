import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { mergeCatalog } from '../../shared/catalog/merge-catalog'
import { useSubscriptions } from '../../shared/catalog/subscriptions'
import { SYNCED } from '../../shared/vocabulary/repo'
import { dataUrl, fetchJson } from '../../shared/catalog/useCatalog'
import { useT } from '../../shared/i18n/prefs'
import { useLibrary } from '../../shared/library/store'
import { hasVault, useSecrets } from '../../shared/secrets'
import { EDITIONS, type Source } from '../../shared/types'
import { loadRepo } from './SourceRepoActions'

/** Downloads every source again: the published catalog, the headlines and the connected repositories. */
export function RefreshSources() {
  const t = useT()
  const client = useQueryClient()
  const unlocked = useSecrets((s) => !!s.accounts)
  const subscribed = useSubscriptions((s) => Object.keys(s.repos).length > 0)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [lines, setLines] = useState<string[]>([])
  const locked = !unlocked && subscribed && hasVault()

  const refresh = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setLines(['…'])
    const problems: string[] = []
    try {
      if (locked && password) {
        await useSecrets.getState().unlock(password).catch(() => problems.push(t('wrongPassword')))
      }
      // "reload" goes to the server and renews the copies of the browser and of the offline worker.
      const fresh = { cache: 'reload' } as const
      const catalog = await fetchJson<Source[]>(dataUrl('sources.json'), fresh)
      // A language without headlines must not stop the others.
      await Promise.allSettled(EDITIONS.map((edition) => fetchJson(dataUrl(`feeds/${edition}.json`), fresh)))
      const accounts = useSecrets.getState().accounts
      if (accounts) {
        // A list whose account is gone is never read again and would hide a newer one.
        const kept = new Set(accounts.map((a) => a.id))
        for (const id of Object.keys(useSubscriptions.getState().repos)) if (!kept.has(id) && id !== SYNCED) useSubscriptions.getState().drop(id)
      } else if (subscribed) problems.push(t('reposSkipped'))
      const repositories = (accounts ?? []).filter((a) => a.platform === 'github' && a.fields.use === 'sources')
      for (const account of repositories) {
        await loadRepo(account).catch((error: Error) => problems.push(`${account.label}: ${error.message}`))
      }
      await client.invalidateQueries()
      const total = mergeCatalog(catalog, useLibrary.getState().sources, useSubscriptions.getState().repos).length
      setLines([`${t('sourcesUpdated')}: ${total}`, ...problems])
      setPassword('')
    } catch {
      setLines([t('refreshFailed'), ...problems])
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="space-y-2" onSubmit={(e) => void refresh(e)}>
      {locked && (
        <>
          <label className="block text-sm" htmlFor="refresh-password">
            {t('masterPassword')}{' '}
            <input id="refresh-password" className="field" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <p className="text-sm opacity-70">{t('refreshLocked')}</p>
        </>
      )}
      <button className="btn-primary" disabled={busy}>{t('updateSources')}</button>
      <div role="status" className="text-sm">
        {lines.map((line) => <p key={line}>{line}</p>)}
      </div>
    </form>
  )
}
