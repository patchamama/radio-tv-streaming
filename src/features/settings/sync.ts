import { merge, type Collection, type Stamped } from '../../shared/library/merge'
import { useLibrary, type LibraryData } from '../../shared/library/store'
import { fromBase64, toBase64 } from '../../shared/vault/crypto'

export interface GitHubAccount {
  repo: string
  token: string
}

export const DEFAULT_REPO = 'radio-tv-streaming-data'

export function parseRepo(input: string): string {
  let path = input.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, '')
  // A bare user or organization gets the default data repository.
  if (/^[\w-]+$/.test(path)) path += `/${DEFAULT_REPO}`
  if (!/^[\w-]+\/(?!\.\.?$)[\w.-]+$/.test(path)) throw new Error('Invalid GitHub repository')
  return path
}

const stable = (v: unknown): string =>
  JSON.stringify(v, (_k, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)))
      : value,
  )

/** Merges a collection with its JSON file in the repository and returns the merged result. */
export async function syncFile<T extends Stamped>(account: GitHubAccount, file: string, local: Collection<T>): Promise<Collection<T>> {
  const url = `https://api.github.com/repos/${parseRepo(account.repo)}/contents/${file}`
  const headers = { accept: 'application/vnd.github+json', authorization: `Bearer ${account.token}` }
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers, cache: 'no-store' })
    if (!res.ok && res.status !== 404) throw new Error(`GitHub HTTP ${res.status}`)
    const current = res.ok ? ((await res.json()) as { sha: string; content: string }) : null
    const remote: Collection<T> = current ? JSON.parse(new TextDecoder().decode(fromBase64(current.content))) : {}
    const merged = merge(local, remote)
    if (current && stable(merged) === stable(remote)) return merged
    const put = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: `chore: sync ${file}`,
        content: toBase64(new TextEncoder().encode(JSON.stringify(merged, null, 1))),
        sha: current?.sha,
      }),
    })
    if (put.ok) return merged
    if (put.status !== 409 && put.status !== 422) throw new Error(`GitHub HTTP ${put.status}`)
  }
  throw new Error('GitHub conflict: please retry')
}

const FILES: Record<keyof LibraryData, string> = {
  favorites: 'favorites.json',
  bookmarks: 'bookmarks.json',
  sources: 'sources.custom.json',
}

export async function syncLibrary(account: GitHubAccount) {
  for (const name of Object.keys(FILES) as (keyof LibraryData)[]) {
    const merged = await syncFile<Stamped>(account, FILES[name], useLibrary.getState()[name])
    // Merge again: the user may have edited while the request was in flight.
    useLibrary.getState().absorb({ [name]: merge<Stamped>(useLibrary.getState()[name], merged) })
  }
}
