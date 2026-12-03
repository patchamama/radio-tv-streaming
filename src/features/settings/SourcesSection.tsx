import { useState, type FormEvent } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { alive, useLibrary } from '../../shared/library/store'
import { CATEGORIES, EDITIONS, LEVELS, type Category, type Edition, type Level, type SourceKind } from '../../shared/types'

const KINDS: SourceKind[] = ['radio', 'tv', 'news', 'podcast', 'youtube', 'audiobook']
const EMPTY = { name: '', url: '', kind: 'radio' as SourceKind, edition: 'de' as Edition, category: 'news' as Category, level: '' as Level | '', logo: '' }

export function SourcesSection() {
  const t = useT()
  const { sources, addSource, remove } = useLibrary()
  const [form, setForm] = useState(EMPTY)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const { level, logo, ...source } = form
    addSource({ ...source, homepage: source.url, logo: logo || new URL('/favicon.ico', source.url).href, cors: true, external: source.kind === 'audiobook', levels: level ? [level] : undefined })
    setForm(EMPTY)
  }
  const select = (key: 'kind' | 'edition' | 'category' | 'level', label: string, options: readonly string[]) => (
    <select className="field" aria-label={label} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })}>
      {key === 'level' && <option value="">{label}</option>}
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  )
  return (
    <>
      <form onSubmit={submit} className="mb-3 flex flex-wrap gap-3">
        <input className="field" required aria-label={t('name')} placeholder={t('name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className="field min-w-64 flex-1" required type="url" pattern="https://.*" aria-label={t('url')} placeholder="https://" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
        <input className="field" type="url" pattern="https://.*" aria-label={t('logoUrl')} placeholder={t('logoUrl')} value={form.logo} onChange={(e) => setForm({ ...form, logo: e.target.value })} />
        {select('kind', t('kind'), KINDS)}
        {select('edition', t('sourceEdition'), EDITIONS)}
        {select('category', t('sourceCategory'), CATEGORIES)}
        {select('level', t('level'), LEVELS)}
        <button className="btn-primary">{t('addSource')}</button>
      </form>
      <p className="mb-2 text-sm opacity-70">{t('customNote')}</p>
      <ul className="space-y-2">
        {alive(sources).map((s) => (
          <li key={s.id} className="card flex items-center gap-3">
            <span className="min-w-0 flex-1 truncate">{s.name} — {s.kind} — {s.edition} — {s.category}</span>
            <button className="btn" onClick={() => remove('sources', s.id)}>{t('delete')}</button>
          </li>
        ))}
      </ul>
    </>
  )
}
