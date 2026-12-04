import { CATEGORIES, EDITIONS, LEVELS, type Source, type SourceKind } from '../../shared/types'
import { fromBase64 } from '../../shared/vault/crypto'
import { parseRepo, type GitHubAccount } from './sync'

export const KINDS: SourceKind[] = ['radio', 'tv', 'news', 'podcast', 'youtube', 'audiobook']
const FILES = ['sources.json', 'sources.custom.json']

const web = (v: unknown) => typeof v === 'string' && /^https?:\/\//i.test(v)
const optionalWeb = (v: unknown) => v === undefined || v === '' || web(v)
const among = (list: readonly string[], v: unknown) => typeof v === 'string' && list.includes(v)

const isGuide = (v: unknown) => {
  if (v === undefined) return true
  const g = v as { type?: unknown; key?: unknown } | null
  return !!g && among(['ard', 'orf', 'wdr'], g.type) && typeof g.key === 'string' && /^[a-z0-9-]+$/i.test(g.key)
}

const isLibrary = (v: unknown) => {
  if (v === undefined) return true
  const l = v as { type?: unknown; key?: unknown } | null
  return !!l && among(['ard', 'arte', 'rtve', 'feed', 'list'], l.type) && typeof l.key === 'string' && /^[a-z0-9-]+$/i.test(l.key)
}

const isChapters = (v: unknown) =>
  v === undefined ||
  (Array.isArray(v) && v.every((c: { time?: unknown; title?: unknown } | null) => !!c && typeof c.time === 'number' && c.time >= 0 && typeof c.title === 'string'))

const isItems = (v: unknown) =>
  v === undefined ||
  (Array.isArray(v) &&
    v.every((i: { videoId?: unknown; title?: unknown; duration?: unknown; chapters?: unknown } | null) =>
      !!i && typeof i.videoId === 'string' && /^[\w-]{11}$/.test(i.videoId) && typeof i.title === 'string' && (i.duration === undefined || typeof i.duration === 'number') && isChapters(i.chapters)))

function isSource(value: unknown): value is Source {
  const s = value as Record<string, unknown> | null
  return (
    !!s && typeof s === 'object' && !s.deleted &&
    typeof s.id === 'string' && typeof s.name === 'string' &&
    among(KINDS, s.kind) && among(EDITIONS, s.edition) && among(CATEGORIES, s.category) &&
    web(s.url) && web(s.homepage) && optionalWeb(s.logo) && isGuide(s.nowPlaying) && isLibrary(s.library) && isItems(s.items) &&
    (s.levels === undefined || (Array.isArray(s.levels) && s.levels.every((l) => among(LEVELS, l))))
  )
}

/** Accepts a list of sources or a synchronized collection; anything unsafe is left out. */
export function parseSources(data: unknown): Source[] {
  const list = Array.isArray(data) ? data : data && typeof data === 'object' ? Object.values(data) : []
  return list.filter(isSource)
}

/** Reads the sources published in a repository. Public repositories need no token. */
export async function readSources(account: GitHubAccount): Promise<Source[]> {
  const repo = parseRepo(account.repo)
  const headers: Record<string, string> = { accept: 'application/vnd.github+json' }
  if (account.token) headers.authorization = `Bearer ${account.token}`
  const found: Source[] = []
  let files = 0
  for (const file of FILES) {
    const res = await fetch(`https://api.github.com/repos/${repo}/contents/${file}`, { headers, cache: 'no-store' })
    if (res.status === 404) continue
    if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`)
    const { content } = (await res.json()) as { content: string }
    found.push(...parseSources(JSON.parse(new TextDecoder().decode(fromBase64(content)))))
    files++
  }
  if (!files) throw new Error(`No sources found in ${repo} (sources.json or sources.custom.json)`)
  return found
}
