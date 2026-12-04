import type { Collection } from '../library/merge'
import { alive, type CustomSource } from '../library/store'
import type { Source } from '../types'
import { sourceKey } from './source-key'

/**
 * Personal sources come first and replace (or, when deleted, hide) a default with the same id or address.
 * Sources from other repositories only add: they never replace one that is already listed.
 */
export function mergeCatalog(defaults: Source[], custom: Collection<CustomSource>, repos: Record<string, Source[]> = {}): Source[] {
  const own = alive(custom)
  const ownKeys = new Set(own.map(sourceKey))
  const base = [...own, ...defaults.filter((s) => !custom[s.id] && !ownKeys.has(sourceKey(s)))]
  const ids = new Set(base.map((s) => s.id))
  const keys = new Set(base.map(sourceKey))
  for (const source of Object.values(repos).flat()) {
    if (custom[source.id] || ids.has(source.id) || keys.has(sourceKey(source))) continue
    ids.add(source.id)
    keys.add(sourceKey(source))
    base.push(source)
  }
  return base
}
