import { useEffect, type ReactNode } from 'react'
import { available } from '../catalog/available'
import type { SourceFilter } from '../catalog/filter'
import { useCatalog } from '../catalog/useCatalog'
import { useT } from '../i18n/prefs'
import { EDITIONS, type SourceKind } from '../types'
import { Chips } from './Chips'
import { FilterPanel } from './FilterPanel'
import { Flag } from './Flag'
import { Icon } from './Icon'

interface Props {
  value: SourceFilter
  onChange: (value: SourceFilter) => void
  /** Extra filter shown above the common ones, with its name while applied. */
  before?: ReactNode
  activeBefore?: string
  /** Kinds the page lists, to offer only categories and levels found among them. */
  kinds?: SourceKind[]
}

export function Filters({ value, onChange, before, activeBefore, kinds }: Props) {
  const t = useT()
  const catalog = useCatalog().data
  const { categories, levels } = available(catalog ?? [], { kinds, edition: value.edition })
  // A choice left over from another language or section would hide everything without a way to see why.
  const staleCategory = !!catalog && !!value.category && !categories.includes(value.category)
  const staleLevel = !!catalog && !!value.level && !levels.includes(value.level)
  useEffect(() => {
    if (staleCategory || staleLevel) onChange({ ...value, ...(staleCategory ? { category: '' } : {}), ...(staleLevel ? { level: '' } : {}) })
    // Only a choice becoming stale matters, not every new callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staleCategory, staleLevel])
  const all = (text: string) => ({ value: '', text, icon: <Icon name="all" size={18} />, always: true })
  return (
    <FilterPanel active={[activeBefore, value.edition, value.category && t(`cat.${value.category}`), value.level, value.text]}>
      {before}
      <Chips label={t('edition')} value={value.edition ?? ''} onChange={(v) => onChange({ ...value, edition: v as SourceFilter['edition'] })}
        options={[all(t('allLanguages')), ...EDITIONS.map((e) => ({ value: e, text: e, icon: <Flag code={e} /> }))]} />
      <Chips label={t('category')} value={value.category ?? ''} onChange={(v) => onChange({ ...value, category: v as SourceFilter['category'] })}
        options={[all(t('allCategories')), ...categories.map((c) => ({ value: c, text: t(`cat.${c}`), icon: <Icon name={c} size={18} /> }))]} />
      {levels.length > 0 && (
        <label className="text-sm">
          {t('level')}{' '}
          <select className="field" value={value.level ?? ''} onChange={(e) => onChange({ ...value, level: e.target.value as SourceFilter['level'] })}>
            <option value="">{t('all')}</option>
            {levels.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
      )}
      <input className="field" type="search" aria-label={t('filterText')} placeholder={t('filterText')} value={value.text ?? ''} onChange={(e) => onChange({ ...value, text: e.target.value })} />
    </FilterPanel>
  )
}
