import type { ReactNode } from 'react'
import { sourceTrack } from '../catalog/source-track'
import { useT } from '../i18n/prefs'
import { FavoriteButton } from '../library/FavoriteButton'
import type { Source } from '../types'
import { Icon } from './Icon'
import { Logo } from './Logo'

export function SourceCard({ source, children }: { source: Source; children?: ReactNode }) {
  const t = useT()
  return (
    <li className="card relative">
      <FavoriteButton track={sourceTrack(source)} corner />
      <div className="flex items-center gap-3 pr-12">
        <Logo src={source.logo} name={source.name} />
        <div className="min-w-0">
          <h3 className="font-semibold">{source.name}</h3>
          <p className="text-sm opacity-70">
            {[source.edition, t(`cat.${source.category}`), source.levels?.join(' · ')].filter(Boolean).join(' — ')}
          </p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {children}
        <a className="icon-action" href={source.homepage} target="_blank" rel="noreferrer" aria-label={`${t('site')}: ${source.name}`} title={t('site')}>
          <Icon name="web" />
        </a>
      </div>
    </li>
  )
}
