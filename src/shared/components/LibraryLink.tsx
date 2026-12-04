import { useT } from '../i18n/prefs'
import type { Source } from '../types'
import { Icon } from './Icon'

/** Opens what a channel or list offers on demand. */
export function LibraryLink({ source }: { source: Source }) {
  const t = useT()
  return (
    <a className="icon-action" href={`#mediathek/${encodeURIComponent(source.id)}`} aria-label={`${t('mediathek')}: ${source.name}`} title={t('mediathek')}>
      <Icon name="mediathek" />
    </a>
  )
}
