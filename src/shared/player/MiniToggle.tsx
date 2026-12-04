import { Icon } from '../components/Icon'
import { useT } from '../i18n/prefs'
import { playerToggle } from './element'
import { usePlayer } from './store'

/** Play or pause on the minimized player, whose own controls are folded away. */
export function MiniToggle() {
  const t = useT()
  const sounding = usePlayer((s) => s.sounding)
  const text = t(sounding ? 'pause' : 'play')
  return (
    <button type="button" className="panel-keep icon-action shrink-0" aria-label={text} title={text} onClick={() => playerToggle.current?.()}>
      <Icon name={sounding ? 'pause' : 'play'} />
    </button>
  )
}
