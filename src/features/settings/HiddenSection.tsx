import { useHidden } from '../../shared/catalog/hidden'
import { Flag } from '../../shared/components/Flag'
import { Icon } from '../../shared/components/Icon'
import { useT } from '../../shared/i18n/prefs'

export function HiddenSection() {
  const t = useT()
  const { channels, show, showAll } = useHidden()
  const list = Object.entries(channels).sort(([, a], [, b]) => a.name.localeCompare(b.name))
  if (!list.length) return <p className="text-sm opacity-70">{t('noHidden')}</p>
  return (
    <>
      <ul className="mb-2 flex flex-col gap-2">
        {list.map(([id, c]) => (
          <li key={id} className="flex items-center gap-2">
            <Flag code={c.edition} />
            <Icon name={c.kind === 'audiobook' ? 'audiobooks' : c.kind} size={18} />
            <span className="min-w-0 flex-1 truncate">{c.name}</span>
            <button type="button" className="btn shrink-0" aria-label={`${t('showAgain')}: ${c.name}`} onClick={() => show(id)}>{t('showAgain')}</button>
          </li>
        ))}
      </ul>
      {list.length > 1 && <button type="button" className="btn" onClick={showAll}>{t('showAllAgain')}</button>}
    </>
  )
}
