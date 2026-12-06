import { Icon } from '../components/Icon'
import { usePrefs, useT } from '../i18n/prefs'
import { PlayerPlace } from './PlayerPlace'

/** Maximizes, restores or minimizes the player, from its top right corner. */
export function PanelSize({ inCard = false }: { inCard?: boolean }) {
  const t = useT()
  const panel = usePrefs((s) => s.playerPanel)
  const choices = [
    ['min', 'minimize', t('playerMin')],
    ['normal', 'normal', t('playerNormal')],
    ['max', 'expand', t('playerMax')],
  ] as const
  return (
    <div className="flex flex-wrap justify-end gap-1">
      {panel === 'normal' && !inCard && <PlayerPlace />}
      {choices.map(([value, icon, label]) =>
        value === panel ? null : (
          <button key={value} type="button" className="size-button" aria-label={label} title={label} onClick={() => usePrefs.setState({ playerPanel: value })}>
            <Icon name={icon} size={18} />
            {/* On tablets and desktops the action is written out, so it is found without guessing the icon. */}
            <span className="hidden text-sm md:inline" aria-hidden="true">{label}</span>
          </button>
        ),
      )}
    </div>
  )
}
