import { useT } from '../i18n/prefs'
import type { SourceFilter } from '../catalog/filter'
import { CATEGORIES, EDITIONS, LEVELS } from '../types'

interface Props {
  value: SourceFilter
  onChange: (value: SourceFilter) => void
}

export function Filters({ value, onChange }: Props) {
  const t = useT()
  const select = (key: 'edition' | 'category' | 'level', options: readonly string[], label: (o: string) => string) => (
    <label className="text-sm">
      {t(key)}{' '}
      <select className="field" value={value[key] ?? ''} onChange={(e) => onChange({ ...value, [key]: e.target.value })}>
        <option value="">{t('all')}</option>
        {options.map((o) => (
          <option key={o} value={o}>{label(o)}</option>
        ))}
      </select>
    </label>
  )
  return (
    <div className="mb-4 flex flex-wrap gap-3">
      {select('edition', EDITIONS, (o) => o)}
      {select('category', CATEGORIES, (o) => t(`cat.${o as (typeof CATEGORIES)[number]}`))}
      {select('level', LEVELS, (o) => o)}
      <input
        className="field"
        type="search"
        aria-label={t('filterText')}
        placeholder={t('filterText')}
        value={value.text ?? ''}
        onChange={(e) => onChange({ ...value, text: e.target.value })}
      />
    </div>
  )
}
