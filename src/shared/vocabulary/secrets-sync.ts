import { GitHubError, githubHeaders, readFile, repoApi, type GitHubAccount } from '../github'
import { decrypt, encrypt, toBase64, type Sealed } from '../vault/crypto'
import { useSecrets, type Account } from '../secrets'

/** What travels, sealed with the master password: the key of Giphy and the tokens that read the repositories of channels. */
const FILE = 'secrets.sealed.json'

/** An account is shared when it is what other devices need to read: a key of Giphy, or a token of a repository of channels. */
export const shared = (a: Account) => a.platform === 'giphy' || (a.platform === 'github' && a.fields.use === 'sources' && !!a.fields.token)

/** What this device knows and the other devices sent, put together. What is here wins; what is only there is added. */
export function mergeAccounts(mine: Account[], theirs: Account[]): { all: Account[]; added: number } {
  const known = new Set(mine.map((a) => a.id))
  const kept = theirs.filter((a) => shared(a) && !known.has(a.id) && !mine.some((m) => m.platform === a.platform && m.label === a.label && JSON.stringify(m.fields) === JSON.stringify(a.fields)))
  return { all: [...mine, ...kept], added: kept.length }
}

/**
 * Sends the shared accounts to the data repository sealed, and brings those another device sent.
 * Only with the master password at hand: without it nothing is sent or read. Answers how many accounts came from elsewhere.
 */
export async function syncSecrets(account: GitHubAccount): Promise<number> {
  const { accounts, password } = useSecrets.getState()
  if (!accounts || !password) return 0
  const url = `${repoApi(account)}/contents/${FILE}`
  const res = await fetch(url, { headers: githubHeaders(account), cache: 'no-store' })
  if (!res.ok && res.status !== 404) throw new GitHubError(res.status)
  const current = res.ok ? ((await res.json()) as { sha: string }) : null
  let theirs: Account[] = []
  if (current) {
    try {
      theirs = await decrypt<Account[]>(JSON.parse(new TextDecoder().decode(await readFile(account, FILE))) as Sealed, password)
    } catch {
      // Sealed with another password, or not whole: it is left as it is and nothing is written over it.
      return 0
    }
  }
  const { all, added } = mergeAccounts(accounts, Array.isArray(theirs) ? theirs : [])
  if (added) await useSecrets.getState().save(all)
  const mine = all.filter(shared)
  const sameAsThere = mine.length === (Array.isArray(theirs) ? theirs.filter(shared).length : 0) && added === 0
  if (!mine.length || sameAsThere) return added
  const content = toBase64(new TextEncoder().encode(JSON.stringify(await encrypt(mine, password))))
  const put = await fetch(url, { method: 'PUT', headers: githubHeaders(account), body: JSON.stringify({ message: 'chore: update sealed settings', content, ...(current && { sha: current.sha }) }) })
  if (!put.ok) throw new GitHubError(put.status)
  return added
}
