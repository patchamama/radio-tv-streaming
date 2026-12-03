import type { SourceFilter } from '../catalog/filter'
import { useT } from '../i18n/prefs'
import { CATEGORIES, EDITIONS, LEVELS } from '../types'
import { Chips } from './Chips'
import { Flag } from './Flag'
import { Icon } from './Icon'

interface Props {
  value: SourceFilter
  onChange: (value: SourceFilter) => void
}

export function Filters({ value, onChange }: Props) {
  const t = useT()
  const all = { value: '', text: t('all'), icon: <Icon name="all" size={18} /> }
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <Chips label={t('edition')} value={value.edition ?? ''} onChange={(v) => onChange({ ...value, edition: v as SourceFilter['edition'] })}
        options={[all, ...EDITIONS.map((e) => ({ value: e, text: e, icon: <Flag code={e} /> }))]} />
      <Chips label={t('category')} value={value.category ?? ''} onChange={(v) => onChange({ ...value, category: v as SourceFilter['category'] })}
        options={[all, ...CATEGORIES.map((c) => ({ value: c, text: t(`cat.${c}`), icon: <Icon name={c} size={18} /> }))]} />
      <label className="text-sm">
        {t('level')}{' '}
        <select className="field" value={value.level ?? ''} onChange={(e) => onChange({ ...value, level: e.target.value as SourceFilter['level'] })}>
          <option value="">{t('all')}</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
      </label>
      <input className="field" type="search" aria-label={t('filterText')} placeholder={t('filterText')} value={value.text ?? ''} onChange={(e) => onChange({ ...value, text: e.target.value })} />
    </div>
  )
}
