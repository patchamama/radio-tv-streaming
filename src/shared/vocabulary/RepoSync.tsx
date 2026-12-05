import { useState } from 'react'
import { GitHubError } from '../github'
import { useT } from '../i18n/prefs'
import { useSecrets } from '../secrets'
import { isPublic, syncVocabulary } from './repo'

/** Saves the vocabulary in one of the GitHub repositories already defined in the vault. */
export function RepoSync() {
  const t = useT()
  const accounts = useSecrets((s) => s.accounts)
  const repos = accounts?.filter((a) => a.platform === 'github' && a.fields.token) ?? []
  const [chosen, setChosen] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'public'>('idle')
  const [message, setMessage] = useState('')
  const account = repos.find((a) => a.id === chosen) ?? repos[0]

  if (!account) {
    return <p className="text-sm opacity-70">{t(accounts ? 'noRepoYet' : 'repoLocked')} <a className="link" href="#settings">{t('accounts')}</a></p>
  }

  const save = async (confirmed: boolean) => {
    const target = { repo: account.fields.repo, token: account.fields.token }
    setState('busy')
    setMessage('…')
    try {
      if (!confirmed && (await isPublic(target))) {
        setState('public')
        return setMessage(t('publicWarning'))
      }
      const count = await syncVocabulary(target)
      setMessage(t('vocabularySaved').replace('{count}', String(count)))
    } catch (error) {
      const refused = error instanceof GitHubError && [401, 403, 404].includes(error.status)
      setMessage(refused ? t('cannotWrite') : error instanceof Error ? error.message : String(error))
    }
    setState('idle')
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <label className="flex items-center gap-2">
        {t('repository')}
        <select className="field" value={account.id} onChange={(e) => { setChosen(e.target.value); setState('idle'); setMessage('') }}>
          {repos.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select>
      </label>
      <button type="button" className="btn-primary" disabled={state === 'busy'} onClick={() => void save(false)}>{t('saveToRepo')}</button>
      {state === 'public' && <button type="button" className="btn" onClick={() => void save(true)}>{t('saveAnyway')}</button>}
      <p role="status" className="w-full">{message}</p>
    </div>
  )
}
