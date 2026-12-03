import type { ReactNode } from 'react'
import type { SourceFilter } from '../catalog/filter'
import { useT } from '../i18n/prefs'
import { CATEGORIES, EDITIONS, LEVELS } from '../types'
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
}

export function Filters({ value, onChange, before, activeBefore }: Props) {
  const t = useT()
  const all = (text: string) => ({ value: '', text, icon: <Icon name="all" size={18} />, always: true })
  return (
    <FilterPanel active={[activeBefore, value.edition, value.category && t(`cat.${value.category}`), value.level, value.text]}>
      {before}
      <Chips label={t('edition')} value={value.edition ?? ''} onChange={(v) => onChange({ ...value, edition: v as SourceFilter['edition'] })}
        options={[all(t('allLanguages')), ...EDITIONS.map((e) => ({ value: e, text: e, icon: <Flag code={e} /> }))]} />
      <Chips label={t('category')} value={value.category ?? ''} onChange={(v) => onChange({ ...value, category: v as SourceFilter['category'] })}
        options={[all(t('allCategories')), ...CATEGORIES.map((c) => ({ value: c, text: t(`cat.${c}`), icon: <Icon name={c} size={18} /> }))]} />
      <label className="text-sm">
        {t('level')}{' '}
        <select className="field" value={value.level ?? ''} onChange={(e) => onChange({ ...value, level: e.target.value as SourceFilter['level'] })}>
          <option value="">{t('all')}</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
      </label>
      <input className="field" type="search" aria-label={t('filterText')} placeholder={t('filterText')} value={value.text ?? ''} onChange={(e) => onChange({ ...value, text: e.target.value })} />
    </FilterPanel>
  )
}
