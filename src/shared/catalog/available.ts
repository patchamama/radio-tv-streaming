import { CATEGORIES, LEVELS, type Edition, type Source, type SourceKind } from '../types'
import { filterSources } from './filter'

/** Which choices lead somewhere: empty ones are not offered. */
export function available(sources: Source[], scope: { kinds?: SourceKind[]; edition?: Edition | '' }) {
  const pool = filterSources(sources, scope)
  return {
    kinds: new Set(pool.map((s) => s.kind)),
    categories: CATEGORIES.filter((c) => pool.some((s) => s.category === c)),
    levels: LEVELS.filter((l) => pool.some((s) => s.levels?.includes(l))),
  }
}
