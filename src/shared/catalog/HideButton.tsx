import { Icon } from '../components/Icon'
import { useT } from '../i18n/prefs'
import type { Source } from '../types'
import { useHidden } from './hidden'

/** Takes a channel out of the lists, until it is brought back from the settings. */
export function HideButton({ source }: { source: Source }) {
  const t = useT()
  const hide = useHidden((s) => s.hide)
  return (
    <button type="button" className="icon-action" aria-label={`${t('hideChannel')}: ${source.name}`} title={t('hideChannelNote')} onClick={() => hide(source)}>
      <Icon name="hide" />
    </button>
  )
}
