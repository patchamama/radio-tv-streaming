import type { Collection } from '../library/merge'
import { alive, type CustomSource } from '../library/store'
import type { Source } from '../types'

/**
 * Personal sources come first and replace (or, when deleted, hide) a default with the same id.
 * Sources from other repositories only add: they never replace one that is already listed.
 */
export function mergeCatalog(defaults: Source[], custom: Collection<CustomSource>, repos: Record<string, Source[]> = {}): Source[] {
  const base = [...alive(custom), ...defaults.filter((s) => !custom[s.id])]
  const ids = new Set(base.map((s) => s.id))
  const urls = new Set(base.map((s) => s.url))
  for (const source of Object.values(repos).flat()) {
    if (custom[source.id] || ids.has(source.id) || urls.has(source.url)) continue
    ids.add(source.id)
    urls.add(source.url)
    base.push(source)
  }
  return base
}
