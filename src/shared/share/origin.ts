import type { Source } from '../types'
import type { Shared } from './link'

/** The catalog as last seen, so that a link can say where its content comes from. */
export const knownSources: { current: Source[] } = { current: [] }

const SECRET = /token|key|auth|secret|pass|sig/i

/** An address with a password or a key in it opens more than what is being shared. */
function isPrivate(address: string) {
  try {
    const url = new URL(address)
    return !!(url.username || url.password) || [...url.searchParams.keys()].some((name) => SECRET.test(name))
  } catch {
    return true
  }
}

/** Adds what somebody without this source needs to add it. */
export function withSource(item: Shared, sources: Source[]): Shared {
  const id = item.channel ?? item.id
  const source = sources.find((s) => s.id === id)
  if (!source || isPrivate(source.url)) return item
  return { ...item, kind: source.kind, feed: source.url, source: source.name, edition: source.edition, category: source.category, logo: item.logo ?? source.logo }
}
