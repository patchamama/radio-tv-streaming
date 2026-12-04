import { Icon } from '../components/Icon'
import { usePrefs, useT } from '../i18n/prefs'
import { POSITIONS } from './layout'

const ICONS = { right: 'dockRight', left: 'dockLeft', top: 'dockTop', bottom: 'dockBottom' } as const

/** Moves the player around the window. Phones always keep it at the bottom, so they are not offered this. */
export function PlayerPlace() {
  const t = useT()
  const { playerPosition, setPlayerPosition } = usePrefs()
  return (
    <div role="group" aria-label={t('playerPlace')} className="mr-auto hidden gap-1 md:flex">
      {POSITIONS.map((place) => (
        <button key={place} type="button" className="size-button aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white" aria-pressed={place === playerPosition} aria-label={t(`place.${place}`)} title={t(`place.${place}`)} onClick={() => setPlayerPosition(place)}>
          <Icon name={ICONS[place]} size={18} />
        </button>
      ))}
    </div>
  )
}
