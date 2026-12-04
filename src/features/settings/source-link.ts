import { parseRepo } from './sync'

const APP = 'https://patchamama.github.io/radio-tv-streaming/'

export interface SourceLink {
  repo: string
  name?: string
  token?: string
}

/** The address a QR code carries. It travels after "#", which browsers never send to a server. */
export function sourceLink({ repo, name, token }: SourceLink): string {
  const query = new URLSearchParams({ repo, ...(name ? { name } : {}), ...(token ? { token } : {}) })
  return `${APP}#add-source?${query}`
}

const REPO = /^[\w-]+\/(?!\.{1,2}$)[\w.-]+$/

/** Reads what a QR code or an address says. Anything else is not a source. */
export function parseSourceLink(text: string): SourceLink | null {
  const value = text.trim()
  const mark = value.indexOf('#add-source?')
  if (mark >= 0) {
    const query = new URLSearchParams(value.slice(mark + '#add-source?'.length))
    const repo = query.get('repo') ?? ''
    if (!REPO.test(repo)) return null
    const name = query.get('name')?.slice(0, 60)
    const token = query.get('token') ?? ''
    return { repo, ...(name ? { name } : {}), ...(/^\w{20,255}$/.test(token) ? { token } : {}) }
  }
  const github = /^https:\/\/github\.com\/([\w-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(value)?.[1]
  const repo = github ?? (REPO.test(value) ? value : '')
  return REPO.test(repo) ? { repo: parseRepo(repo) } : null
}
