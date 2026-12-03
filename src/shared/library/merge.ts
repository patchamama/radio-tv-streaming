import { isSpotifyUri } from '../spotify-play'

export interface Stamped {
  id: string
  updatedAt: number
  deleted?: boolean
}

export type Collection<T extends Stamped> = Record<string, T>

const webAddress = (value: unknown) => value === undefined || (typeof value === 'string' && /^https?:\/\//i.test(value))

/** Remote and imported files are untrusted input. */
function isValid(id: string, record: unknown): boolean {
  const r = record as { id?: unknown; updatedAt?: unknown; url?: unknown; homepage?: unknown; logo?: unknown; track?: { url?: unknown; link?: unknown } } | null
  if (!r || typeof r !== 'object' || r.id !== id || typeof r.updatedAt !== 'number') return false
  const media = r.track?.url
  const playable = typeof media === 'string' && isSpotifyUri(media) ? undefined : media
  return [r.url, r.homepage, r.logo || undefined, playable, r.track?.link || undefined].every(webAddress)
}

/** Last write wins per record; deletions travel as tombstones. */
export function merge<T extends Stamped>(local: Collection<T>, remote: Collection<T>): Collection<T> {
  const out: Collection<T> = { ...local }
  for (const [id, record] of Object.entries(remote && typeof remote === 'object' ? remote : {})) {
    if (isValid(id, record) && (!out[id] || record.updatedAt > out[id].updatedAt)) out[id] = record
  }
  return out
}
