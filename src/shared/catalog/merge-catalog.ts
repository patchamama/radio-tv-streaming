import type { Collection } from '../library/merge'
import { alive, type CustomSource } from '../library/store'
import type { Source } from '../types'

/** Personal sources come first and replace (or, when deleted, hide) a default with the same id. */
export const mergeCatalog = (defaults: Source[], custom: Collection<CustomSource>): Source[] => [
  ...alive(custom),
  ...defaults.filter((s) => !custom[s.id]),
]
