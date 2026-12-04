import { useT } from '../i18n/prefs'
import { Icon } from './Icon'

/** Opens everything a source published. */
export function ChannelLink({ id, name }: { id: string; name: string }) {
  const t = useT()
  return (
    <a className="icon-action" href={`#channel/${encodeURIComponent(id)}`} aria-label={`${t('openChannel')}: ${name}`} title={t('openChannel')}>
      <Icon name="channel" />
    </a>
  )
}
