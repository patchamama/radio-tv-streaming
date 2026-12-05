import { Icon } from '../components/Icon'
import { useT } from '../i18n/prefs'
import { playerToggle } from './element'
import { usePlayer } from './store'

/** Play or pause by one large button, among the tools of the player or on the minimized one. */
export function PlayToggle({ className }: { className: string }) {
  const t = useT()
  const sounding = usePlayer((s) => s.sounding)
  const text = t(sounding ? 'pause' : 'play')
  return (
    <button type="button" className={`${className} icon-action shrink-0`} aria-label={text} title={text} onClick={() => playerToggle.current?.()}>
      <Icon name={sounding ? 'pause' : 'play'} />
    </button>
  )
}
