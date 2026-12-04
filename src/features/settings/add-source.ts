import { create } from 'zustand'
import { useSecrets, type Account } from '../../shared/secrets'
import { loadRepo } from './SourceRepoActions'
import { parseSourceLink, type SourceLink } from './source-link'

/** A scanned or opened source waiting for the person's confirmation. Kept in memory only. */
export const useScan = create<{ pending: SourceLink | null }>()(() => ({ pending: null }))

/** Takes a source out of the page address, so a token does not stay in it or in the history. */
export function takeSourceFromAddress(): boolean {
  if (!window.location.hash.startsWith('#add-source?')) return false
  useScan.setState({ pending: parseSourceLink(window.location.hash) })
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#settings`)
  return true
}

/** Stores the repository in the encrypted vault and reads its sources. Returns how many it has. */
export async function addSourceRepo(link: SourceLink, password: string, token: string): Promise<number> {
  if (!useSecrets.getState().accounts) await useSecrets.getState().unlock(password)
  const { accounts, save } = useSecrets.getState()
  const existing = accounts!.find((a) => a.platform === 'github' && a.fields.use === 'sources' && a.fields.repo === link.repo)
  const account: Account = {
    id: existing?.id ?? crypto.randomUUID(),
    platform: 'github',
    label: link.name || existing?.label || link.repo,
    fields: { repo: link.repo, use: 'sources', token: token || existing?.fields.token || '' },
  }
  // Read first: a repository that cannot be read is not kept.
  const count = await loadRepo(account)
  await save(existing ? accounts!.map((a) => (a.id === account.id ? account : a)) : [...accounts!, account])
  return count
}
