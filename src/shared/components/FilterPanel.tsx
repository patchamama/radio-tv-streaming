import type { ReactNode } from 'react'
import { useT } from '../i18n/prefs'
import { useFilterPanel } from './filter-panel'
import { Icon } from './Icon'

/** While folded, the filters in force are still named so a short list never looks like missing content. */
export function FilterPanel({ active, children }: { active: (string | undefined)[]; children: ReactNode }) {
  const t = useT()
  const { open, toggle } = useFilterPanel()
  const applied = active.filter(Boolean)
  if (open) return <div id="filters" className="mb-4 flex flex-wrap items-center gap-3">{children}</div>
  if (!applied.length) return null
  return (
    <button type="button" className="chip mb-3 inline-flex items-center gap-1.5" onClick={toggle}>
      <Icon name="filter" size={16} /> {t('filters')}: {applied.join(' · ')}
    </button>
  )
}
