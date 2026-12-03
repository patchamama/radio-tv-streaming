import type { ReactNode } from 'react'
import { useT } from '../i18n/prefs'
import type { Source } from '../types'

export function SourceCard({ source, children }: { source: Source; children?: ReactNode }) {
  const t = useT()
  return (
    <li className="card">
      <h3 className="font-semibold">{source.name}</h3>
      <p className="text-sm opacity-70">
        {[source.edition, t(`cat.${source.category}`), source.levels?.join(' · ')].filter(Boolean).join(' — ')}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {children}
        <a className="link text-sm" href={source.homepage} target="_blank" rel="noreferrer">{t('site')}</a>
      </div>
    </li>
  )
}
