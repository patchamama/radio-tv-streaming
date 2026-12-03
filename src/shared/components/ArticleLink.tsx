import { useT } from '../i18n/prefs'
import { Icon } from './Icon'

/** Opens the written article (or the page of a source) in a new browser tab. */
export function ArticleLink({ href, title }: { href: string; title: string }) {
  const t = useT()
  return (
    <a className="icon-action" href={href} target="_blank" rel="noreferrer" aria-label={`${t('read')}: ${title}`} title={t('read')}>
      <Icon name="article" />
    </a>
  )
}
