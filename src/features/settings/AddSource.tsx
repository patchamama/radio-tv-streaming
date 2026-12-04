import { useState, type FormEvent } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { hasVault, useSecrets } from '../../shared/secrets'
import { addSourceRepo, useScan } from './add-source'
import { QrScanner } from './QrScanner'
import { parseSourceLink, type SourceLink } from './source-link'

export function AddSource() {
  const t = useT()
  const pending = useScan((s) => s.pending)
  const [message, setMessage] = useState('')
  return (
    <div className="space-y-3">
      {pending ? (
        <Confirm key={pending.repo} link={pending} done={setMessage} />
      ) : (
        <QrScanner onText={(text) => {
          const link = parseSourceLink(text)
          setMessage(link ? '' : t('notASource'))
          useScan.setState({ pending: link })
        }} />
      )}
      <p role="status" className="text-sm">{message}</p>
    </div>
  )
}

/** Nothing is read or stored until the person agrees: a QR code can come from anyone. */
function Confirm({ link, done }: { link: SourceLink; done: (message: string) => void }) {
  const t = useT()
  const unlocked = useSecrets((s) => !!s.accounts)
  const [password, setPassword] = useState('')
  const [token, setToken] = useState(link.token ?? '')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    done('…')
    try {
      const count = await addSourceRepo(link, password, token.trim())
      done(`${count} ${t('sourcesCount')}`)
      useScan.setState({ pending: null })
    } catch (error) {
      done(error instanceof Error && error.name !== 'OperationError' ? error.message : t('wrongPassword'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={(e) => void submit(e)} className="card space-y-2">
      <p className="font-semibold">{t('addFrom')} <code>{link.repo}</code>{link.name && ` (${link.name})`}?</p>
      <label className="block text-sm">
        {t('tokenOptional')}{' '}
        <input className="field" type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} />
      </label>
      {!unlocked && (
        <label className="block text-sm" htmlFor="add-source-password">
          {t('masterPassword')}{' '}
          <input id="add-source-password" className="field" type="password" required minLength={8} autoComplete={hasVault() ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
      )}
      <p className="text-sm opacity-70">{t('addSourceNote')}</p>
      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" disabled={busy}>{t('addThese')}</button>
        <button type="button" className="btn" onClick={() => { useScan.setState({ pending: null }); done('') }}>{t('cancel')}</button>
      </div>
    </form>
  )
}
