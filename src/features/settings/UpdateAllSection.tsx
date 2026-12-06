import { useState } from 'react'
import { GitHubError } from '../../shared/github'
import { useT } from '../../shared/i18n/prefs'
import { useSecrets } from '../../shared/secrets'
import { useSubscriptions } from '../../shared/catalog/subscriptions'
import { isPublic, syncVocabulary } from '../../shared/vocabulary/repo'
import { syncLibrary } from './sync'

/** One button that brings together everything kept in the data repository: vocabulary, imported channels, favourites, bookmarks and own sources. */
export function UpdateAllSection() {
  const t = useT()
  const accounts = useSecrets((s) => s.accounts)
  const repos = accounts?.filter((a) => a.platform === 'github' && a.fields.token) ?? []
  const [chosen, setChosen] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'public'>('idle')
  const [message, setMessage] = useState('')
  const account = repos.find((a) => a.id === chosen) ?? repos[0]

  const run = async (confirmed: boolean) => {
    if (!account) return setMessage(t(accounts ? 'updateAllNeedsRepo' : 'updateAllLocked'))
    const target = { repo: account.fields.repo, token: account.fields.token }
    setState('busy')
    setMessage('…')
    try {
      if (!confirmed && (await isPublic(target))) {
        setState('public')
        return setMessage(t('publicWarning'))
      }
      const words = await syncVocabulary(target)
      await syncLibrary(target)
      const channels = Object.values(useSubscriptions.getState().repos).reduce((n, list) => n + list.length, 0)
      setMessage(t('updateAllDone').replace('{words}', String(words)).replace('{channels}', String(channels)))
    } catch (error) {
      const refused = error instanceof GitHubError && [401, 403, 404].includes(error.status)
      setMessage(refused ? t('cannotWrite') : error instanceof Error ? error.message : String(error))
    }
    setState('idle')
  }

  return (
    <div className="space-y-2 text-sm">
      <p className="opacity-70">{t('updateAllNote')}</p>
      {account && repos.length > 1 && (
        <label className="flex items-center gap-2">
          {t('repository')}
          <select className="field" value={account.id} onChange={(e) => { setChosen(e.target.value); setState('idle'); setMessage('') }}>
            {repos.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </label>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary" disabled={state === 'busy'} onClick={() => void run(false)}>{t('updateAllButton')}</button>
        {state === 'public' && <button type="button" className="btn" onClick={() => void run(true)}>{t('saveAnyway')}</button>}
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  )
}
