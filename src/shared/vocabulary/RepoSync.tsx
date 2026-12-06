import { useState, type FormEvent } from 'react'
import { GitHubError, parseRepo } from '../github'
import { useT } from '../i18n/prefs'
import { hasVault, useSecrets } from '../secrets'
import { isPublic, syncVocabulary } from './repo'

/** Brings the vocabulary of this device and of the others together, through one of the GitHub repositories of the vault. */
export function RepoSync() {
  const t = useT()
  const accounts = useSecrets((s) => s.accounts)
  const repos = accounts?.filter((a) => a.platform === 'github' && a.fields.token) ?? []
  const [chosen, setChosen] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'public'>('idle')
  const [message, setMessage] = useState('')
  const account = repos.find((a) => a.id === chosen) ?? repos[0]

  if (!account) return <Connect />

  const update = async (confirmed: boolean) => {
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
      <button type="button" className="btn-primary" disabled={state === 'busy'} onClick={() => void update(false)}>{t('updateRepo')}</button>
      {state === 'public' && <button type="button" className="btn" onClick={() => void update(true)}>{t('saveAnyway')}</button>}
      <p role="status" className="w-full">{message}</p>
      <p className="w-full opacity-70">{t('repoSyncNote')}</p>
    </div>
  )
}

/** No repository with a token yet: it is asked for here, and kept in the vault with the rest. */
function Connect() {
  const t = useT()
  const unlocked = useSecrets((s) => !!s.accounts)
  const [repo, setRepo] = useState('')
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setMessage('…')
    try {
      const target = parseRepo(repo)
      if (!unlocked) await useSecrets.getState().unlock(password)
      const kept = useSecrets.getState().accounts ?? []
      await useSecrets.getState().save([...kept, { id: crypto.randomUUID(), platform: 'github', label: target, fields: { repo: target, token: token.trim() } }])
      setMessage('')
    } catch (error) {
      setMessage(error instanceof Error && error.name !== 'OperationError' ? error.message : t('wrongPassword'))
    }
  }
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-2 text-sm">
      <p>{t('connectRepo')}</p>
      <label className="block">
        {t('repoOrUser')}{' '}
        <input className="field" required autoComplete="off" value={repo} onChange={(e) => setRepo(e.target.value)} />
      </label>
      <label className="block">
        {t('githubToken')}{' '}
        <input className="field" type="password" required autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} />
      </label>
      {!unlocked && (
        <label className="block">
          {t('vaultPasswordHere')}{' '}
          <input className="field" type="password" required minLength={8} autoComplete={hasVault() ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
      )}
      <button className="btn-primary">{t('connectAndUpdate')}</button>
      {message && <p role="status">{message}</p>}
    </form>
  )
}
