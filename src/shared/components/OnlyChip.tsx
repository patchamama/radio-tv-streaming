import { useT } from '../i18n/prefs'
import { Icon } from './Icon'

/** Shows the channel chosen at random and lets the listener go back to all of them. */
export function OnlyChip({ name, onClear }: { name: string; onClear: () => void }) {
  const t = useT()
  return (
    <button type="button" className="chip mb-3 inline-flex items-center gap-1.5" aria-label={`${t('showAll')}: ${name}`} title={t('showAll')} onClick={onClear}>
      <Icon name="random" size={16} /> {name} <span aria-hidden="true">✕</span>
    </button>
  )
}
