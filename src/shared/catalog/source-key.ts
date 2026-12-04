import type { Source } from '../types'

/** Two entries are the same source when they are of one kind and point to one address. */
export const sourceKey = (s: Pick<Source, 'kind' | 'url'>) => `${s.kind} ${String(s.url).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '')}`
