import { useState, type FormEvent } from 'react'
import { EXAMPLE_REPO, EXAMPLE_VIEWER, GitHubError, parseRepo } from '../github'
import { usePrefs, useT } from '../i18n/prefs'
import type { MessageKey } from '../i18n/messages'
import { hasVault, useSecrets } from '../secrets'
import { SyncGuide } from './SyncGuide'
import { importVocabulary, isPublic, syncVocabulary, testRepo } from './repo'

const VERDICT = { ok: 'connOkWrite', read: 'connOkRead', missing: 'connMissing', token: 'connToken', offline: 'connOffline' } as const satisfies Record<string, MessageKey>

/** Brings the vocabulary of this device and of the others together, through a GitHub repository of the vault. */
export function RepoSync() {
  const t = useT()
  const accounts = useSecrets((s) => s.accounts)
  const dataRepo = usePrefs((s) => s.dataRepo)
  const repos = accounts?.filter((a) => a.platform === 'github' && a.fields.token) ?? []
  const [chosen, setChosen] = useState('')
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<'idle' | 'busy' | 'public'>('idle')
  const [message, setMessage] = useState('')
  const [repo, setRepo] = useState('')
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const account = repos.find((a) => a.id === chosen) ?? repos[0]
  const unlocked = !!accounts

  const run = async (target: { repo: string; token: string }, confirmed: boolean) => {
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

  const update = (confirmed: boolean) => {
    // Nothing to update through yet: the options open to ask for it.
    if (!account) {
      setOpen(true)
      return setMessage(t('connectFirst'))
    }
    void run({ repo: account.fields.repo, token: account.fields.token }, confirmed)
  }

  const connect = async (e: FormEvent) => {
    e.preventDefault()
    try {
      const target = { repo: parseRepo(repo), token: token.trim() }
      if (!unlocked) await useSecrets.getState().unlock(password)
      const kept = useSecrets.getState().accounts ?? []
      await useSecrets.getState().save([...kept, { id: crypto.randomUUID(), platform: 'github', label: target.repo, fields: target }])
      await run(target, false)
    } catch (error) {
      setMessage(error instanceof Error && error.name !== 'OperationError' ? error.message : t('wrongPassword'))
    }
  }

  const example = async () => {
    setMessage('…')
    try {
      const count = await importVocabulary({ repo: EXAMPLE_REPO, token: '' })
      setMessage(t('exampleLoaded').replace('{count}', String(count)))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error))
    }
  }

  const test = async () => {
    try {
      const target = account ? { repo: account.fields.repo, token: account.fields.token } : { repo: repo.trim() && parseRepo(repo), token: token.trim() }
      if (!target.repo || !target.token) return setMessage(t('connNeedData'))
      setMessage('…')
      const found = await testRepo(target)
      setMessage(`${t(VERDICT[found.state]).replace('{repo}', found.repo)}${found.public && found.state !== 'missing' && found.state !== 'token' ? ` ${t('publicWarning')}` : ''}`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error))
    }
  }

  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary" disabled={state === 'busy'} onClick={() => update(false)}>{t('updateRepo')}</button>
        {state === 'public' && <button type="button" className="btn" onClick={() => update(true)}>{t('saveAnyway')}</button>}
        <button type="button" className="quiet-button" aria-expanded={open} aria-controls="repo-options" onClick={() => setOpen(!open)}>{t('connectionOptions')}</button>
      </div>
      {open && (
        <form id="repo-options" onSubmit={(e) => void connect(e)} className="card space-y-2">
          <SyncGuide />
          {account ? (
            <label className="flex items-center gap-2">
              {t('repository')}
              <select className="field" value={account.id} onChange={(e) => { setChosen(e.target.value); setState('idle'); setMessage('') }}>
                {repos.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
            </label>
          ) : (
            <>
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
            </>
          )}
          <label className="block">
            {t('dataRepoName')}{' '}
            <input className="field" value={dataRepo} spellCheck={false} onChange={(e) => usePrefs.setState({ dataRepo: e.target.value })} />
          </label>
          <p className="opacity-70">{t('dataRepoNote')}</p>
          <div className="flex flex-wrap gap-2">
            {!account && <button className="btn-primary">{t('connectAndUpdate')}</button>}
            <button type="button" className="btn" onClick={() => void test()}>{t('testConnection')}</button>
          </div>
          <div className="space-y-1 border-t border-black/10 pt-2 dark:border-white/10">
            <p className="opacity-70">{t('exampleNote')}</p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn" onClick={() => void example()}>{t('loadExample')}</button>
              <a className="link" href={EXAMPLE_VIEWER} target="_blank" rel="noopener noreferrer">{t('openViewer')}</a>
              <a className="link" href={`https://github.com/${EXAMPLE_REPO}`} target="_blank" rel="noopener noreferrer">{t('openExampleRepo')}</a>
            </div>
          </div>
        </form>
      )}
      {message && <p role="status">{message}</p>}
      <p className="opacity-70">{t('repoSyncNote')}</p>
    </div>
  )
}
