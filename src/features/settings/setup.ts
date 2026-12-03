import { merge } from '../../shared/library/merge'
import { useLibrary, type CustomSource } from '../../shared/library/store'
import type { Source } from '../../shared/types'
import { parseRepo, type GitHubAccount } from './sync'

const api = (token: string, path: string, init?: RequestInit) =>
  fetch(`https://api.github.com${path}`, {
    ...init,
    cache: 'no-store',
    headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}` },
  })

/** Uses the repository if it exists; otherwise creates it as a private one. */
export async function ensureRepo(account: GitHubAccount): Promise<{ created: boolean; private: boolean }> {
  const path = parseRepo(account.repo)
  const [owner, name] = path.split('/')
  const existing = await api(account.token, `/repos/${path}`)
  if (existing.ok) return { created: false, private: !!((await existing.json()) as { private?: boolean }).private }
  if (existing.status !== 404) throw new Error(`GitHub HTTP ${existing.status}`)
  const me = await api(account.token, '/user')
  if (!me.ok) throw new Error(`GitHub HTTP ${me.status}`)
  const { login } = (await me.json()) as { login: string }
  const target = login.toLowerCase() === owner.toLowerCase() ? '/user/repos' : `/orgs/${owner}/repos`
  const created = await api(account.token, target, {
    method: 'POST',
    body: JSON.stringify({ name, private: true, auto_init: true, description: 'Sources, favorites and bookmarks for Radio TV Streaming' }),
  })
  if (created.status === 403 || created.status === 404) {
    throw new Error('The token has no permission to create repositories. Use a classic token with the "repo" scope, or create the repository yourself.')
  }
  if (!created.ok) throw new Error(`GitHub HTTP ${created.status}`)
  return { created: true, private: true }
}

/** Adds the default catalog to the personal sources. Existing edits and deletions win. */
export function copyDefaultSources(defaults: Source[]) {
  const copies = Object.fromEntries(defaults.map((s): [string, CustomSource] => [s.id, { ...s, updatedAt: 1 }]))
  useLibrary.getState().absorb({ sources: merge(useLibrary.getState().sources, copies) })
}
