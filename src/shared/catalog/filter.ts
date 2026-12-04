import type { Category, Edition, Level, Source, SourceKind } from '../types'

export interface SourceFilter {
  kinds?: SourceKind[]
  edition?: Edition | ''
  category?: Category | ''
  level?: Level | ''
  text?: string
}

export const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function filterSources(sources: Source[], f: SourceFilter): Source[] {
  const text = normalize(f.text?.trim() ?? '')
  return sources.filter(
    (s) =>
      (!f.kinds || f.kinds.includes(s.kind)) &&
      // Music needs no language: it is offered with every one of them.
      (!f.edition || s.edition === f.edition || s.category === 'music') &&
      (!f.category || s.category === f.category) &&
      (!f.level || (s.levels?.includes(f.level) ?? false)) &&
      (!text || normalize(s.name).includes(text)),
  )
}
