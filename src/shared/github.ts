import { usePrefs } from './i18n/prefs'
import { merge, type Collection, type Stamped } from './library/merge'
import { fromBase64, toBase64 } from './vault/crypto'

export interface GitHubAccount {
  repo: string
  token: string
}

export const DEFAULT_REPO = 'radio-tv-streaming-data'

/** A public repository with words, sound and transcripts to practise with. */
export const EXAMPLE_REPO = 'patchamama/radio-tv-streaming-data-example'
export const EXAMPLE_VIEWER = 'https://patchamama.github.io/radio-tv-streaming-data-example/'

export function parseRepo(input: string): string {
  let path = input.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, '')
  // A bare user or organization gets the default data repository.
  if (/^[\w-]+$/.test(path)) path += `/${usePrefs.getState().dataRepo.trim() || DEFAULT_REPO}`
  if (!/^[\w-]+\/(?!\.\.?$)[\w.-]+$/.test(path)) throw new Error('Invalid GitHub repository')
  return path
}

export const repoApi = (account: GitHubAccount) => `https://api.github.com/repos/${parseRepo(account.repo)}`

export const githubHeaders = (account: GitHubAccount, accept = 'application/vnd.github+json') => ({ accept, ...(account.token && { authorization: `Bearer ${account.token}` }) })

export class GitHubError extends Error {
  readonly status: number
  constructor(status: number) {
    super(`GitHub HTTP ${status}`)
    this.status = status
  }
}

/** The bytes of a file of the repository, whatever its size. */
export async function readFile(account: GitHubAccount, file: string): Promise<ArrayBuffer> {
  const res = await fetch(`${repoApi(account)}/contents/${file}`, { headers: githubHeaders(account, 'application/vnd.github.raw+json'), cache: 'no-store' })
  if (!res.ok) throw new GitHubError(res.status)
  return res.arrayBuffer()
}

const stable = (v: unknown): string =>
  JSON.stringify(v, (_k, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)))
      : value,
  )

/** Merges a collection with its JSON file in the repository and returns the merged result. `accept` drops remote records of the wrong shape. */
export async function syncFile<T extends Stamped>(account: GitHubAccount, file: string, local: Collection<T>, accept?: (record: unknown) => boolean): Promise<Collection<T>> {
  const url = `${repoApi(account)}/contents/${file}`
  const headers = githubHeaders(account)
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers, cache: 'no-store' })
    if (!res.ok && res.status !== 404) throw new GitHubError(res.status)
    const current = res.ok ? ((await res.json()) as { sha: string; content: string }) : null
    // Past a megabyte the content does not come along and is asked for by itself.
    const bytes = current && (current.content ? fromBase64(current.content) : new Uint8Array(await readFile(account, file)))
    let remote: Collection<T> = bytes ? JSON.parse(new TextDecoder().decode(bytes)) : {}
    if (accept) remote = Object.fromEntries(Object.entries(remote).filter(([, record]) => accept(record)))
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
    if (put.status !== 409 && put.status !== 422) throw new GitHubError(put.status)
  }
  throw new Error('GitHub conflict: please retry')
}
