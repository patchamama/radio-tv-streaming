import { sourceKey } from '../../shared/catalog/source-key'
import { merge, type Collection, type Stamped } from '../../shared/library/merge'
import { alive, type Bookmark, type CustomSource, type Favorite } from '../../shared/library/store'
import type { Source } from '../../shared/types'
import { parseSources } from './source-repo'

export interface Summary { added: number; skipped: number }

const sameContent = (a: Source, b: Source) => (['name', 'kind', 'url', 'edition', 'category'] as const).every((k) => a[k] === b[k])

/** Adds only the sources that are not listed yet; a changed copy of a listed id replaces it instead. */
export function mergeSources(local: Collection<CustomSource>, incoming: unknown, defaults: Source[]): { result: Collection<CustomSource> } & Summary {
  const asList = Array.isArray(incoming)
  const records = (asList ? incoming : Object.values((incoming as object | null) ?? {})) as (CustomSource | null)[]
  const keys = new Set([...alive(local), ...defaults.filter((d) => !local[d.id])].map(sourceKey))
  const byId = new Map(defaults.map((d) => [d.id, d]))
  let result = local
  let added = 0
  let skipped = 0
  for (const record of records) {
    if (!record || typeof record.id !== 'string') continue
    const stamped: CustomSource = asList ? { ...record, updatedAt: Date.now() } : record
    // Deletions of a synchronized collection have no content to check.
    if (!record.deleted && !parseSources([record]).length) continue
    const mine = local[record.id]
    const builtIn = byId.get(record.id)
    const repeated = mine ? asList : builtIn ? !record.deleted && sameContent(builtIn, record) : keys.has(sourceKey(record))
    if (repeated) {
      skipped++
      continue
    }
    const next = merge(result, { [record.id]: stamped })
    if (next[record.id] !== result[record.id]) {
      if (!record.deleted) added++
    } else skipped++
    result = next
    keys.add(sourceKey(record))
  }
  return { result, added, skipped }
}

/** Favorites and bookmarks of the same audio are one, whatever their id. */
export function mergeMarks<T extends Favorite | Bookmark>(local: Collection<T>, incoming: Collection<T>): Collection<T> {
  const identity = (r: T) => `${r.track?.url} ${'time' in r ? `${r.time} ${r.note}` : ''}`
  const known = new Map(alive(local).map((r) => [identity(r), r.id]))
  const fresh: Collection<Stamped> = {}
  for (const [id, record] of Object.entries(incoming ?? {})) {
    if (!record || typeof record !== 'object') continue
    const twin = known.get(identity(record))
    if (twin && twin !== id) continue
    fresh[id] = record
    if (!record.deleted) known.set(identity(record), id)
  }
  return merge<Stamped>(local, fresh) as Collection<T>
}
