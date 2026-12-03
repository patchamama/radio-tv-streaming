import { useState, type FormEvent } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { hasVault, PLATFORMS, useSecrets, type Account, type Platform } from '../../shared/secrets'
import { authorizeUrl, redirectUri, spotifyToken } from '../../shared/spotify'
import { RepoSetup } from './RepoSetup'
import { parseRepo, syncLibrary } from './sync'

const HIDDEN = ['token', 'secret', 'key']

export function VaultSection() {
  const t = useT()
  const { accounts, unlock, save, lock, forget } = useSecrets()
  const [password, setPassword] = useState('')
  const [platform, setPlatform] = useState<Platform>('github')
  const [label, setLabel] = useState('')
  const [fields, setFields] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')

  const attempt = async (work: () => Promise<void>, done = '') => {
    setMessage('…')
    try {
      await work()
      setMessage(done)
    } catch (error) {
      setMessage(error instanceof Error && error.message ? error.message : t('wrongPassword'))
    }
  }

  if (!accounts) {
    return (
      <form
        className="flex flex-wrap items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          void attempt(async () => {
            await unlock(password).catch(() => {
              throw new Error(t('wrongPassword'))
            })
            setPassword('')
          })
        }}
      >
        <input className="field" type="password" autoComplete="current-password" minLength={8} required aria-label={t('masterPassword')} placeholder={t('masterPassword')} value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn-primary">{t('unlock')}</button>
        {hasVault() && <button type="button" className="btn" onClick={() => { forget(); setMessage('') }}>{t('forget')}</button>}
        <p role="status" className="w-full text-sm">{message}</p>
      </form>
    )
  }

  const add = (e: FormEvent) => {
    e.preventDefault()
    void attempt(async () => {
      const stored = platform === 'github' ? { ...fields, repo: parseRepo(fields.repo ?? '') } : fields
      const account: Account = { id: crypto.randomUUID(), platform, label: label.trim() || stored.repo || platform, fields: stored }
      await save([...accounts, account])
      setFields({})
      setLabel('')
    })
  }

  return (
    <>
      <ul className="mb-3 space-y-2">
        {accounts.map((a) => (
          <li key={a.id} className="card flex flex-wrap items-center gap-3">
            <span className="flex-1">{a.platform} — {a.label}</span>
            {a.platform === 'github' && (
              <button className="btn-primary" onClick={() => void attempt(() => syncLibrary({ repo: a.fields.repo, token: a.fields.token }), t('synced'))}>{t('syncNow')}</button>
            )}
            {a.platform === 'github' && (
              <RepoSetup account={{ repo: a.fields.repo, token: a.fields.token }} run={(work) => {
                setMessage('…')
                work().then(setMessage, (error: Error) => setMessage(error.message))
              }} />
            )}
            {a.platform === 'spotify' && (
              <button className="btn-primary" onClick={() => void authorizeUrl(a.fields.clientId, a.id, redirectUri()).then((url) => window.location.assign(url))}>
                {spotifyToken(a.id) ? t('connected') : t('connect')}
              </button>
            )}
            <button className="btn" onClick={() => void attempt(() => save(accounts.filter((x) => x.id !== a.id)))}>{t('delete')}</button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex flex-wrap items-center gap-3">
        <select className="field" aria-label={t('platform')} value={platform} onChange={(e) => { setPlatform(e.target.value as Platform); setFields({}) }}>
          {Object.keys(PLATFORMS).map((p) => <option key={p}>{p}</option>)}
        </select>
        <input className="field" aria-label={t('label')} placeholder={t('label')} value={label} onChange={(e) => setLabel(e.target.value)} />
        {PLATFORMS[platform].map((f) => (
          <input key={f} className="field" required aria-label={f} placeholder={f} autoComplete="off" type={HIDDEN.includes(f) ? 'password' : 'text'}
            value={fields[f] ?? ''} onChange={(e) => setFields({ ...fields, [f]: e.target.value.trim() })} />
        ))}
        <button className="btn-primary">{t('addAccount')}</button>
        <button type="button" className="btn" onClick={lock}>{t('lock')}</button>
      </form>
      {platform === 'spotify' && <p className="mt-2 text-sm">{t('spotifyHelp')} <code>{redirectUri()}</code></p>}
      {platform === 'github' && <p className="mt-2 text-sm">{t('githubHelp')}</p>}
      <p role="status" className="mt-2 text-sm">{message}</p>
    </>
  )
}
