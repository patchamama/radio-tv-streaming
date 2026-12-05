import { useEffect, useState } from 'react'
import { Icon } from '../components/Icon'
import { useT } from '../i18n/prefs'
import { useCarry } from './carry-on'
import { playerElement } from './element'
import { usePlayer } from './store'

/** Time given to the sound to start by itself. */
const WAIT = 3000

/** Some browsers let no sound start without a touch: then one is asked for. */
export function CarryOnNotice() {
  const t = useT()
  const waiting = useCarry((s) => s.waiting)
  const track = usePlayer((s) => s.track)
  const sounding = usePlayer((s) => s.sounding)
  const [late, setLate] = useState(false)
  const pending = !!waiting && track?.url === waiting && !sounding
  useEffect(() => {
    // Heard, closed or changed for another: there is nothing left to ask.
    if (waiting && !pending) useCarry.setState({ waiting: null })
  }, [waiting, pending])
  useEffect(() => {
    if (!pending) return
    const timer = setTimeout(() => setLate(true), WAIT)
    return () => clearTimeout(timer)
  }, [pending])
  if (!pending || !late) return null
  return (
    <div role="status" className="carry-on">
      <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={() => {
        usePlayer.setState({ autoplay: true })
        void playerElement.current?.play()?.catch(() => {})
      }}>
        <Icon name="play" size={20} />{t('carryOn').replace('{title}', track.title)}
      </button>
    </div>
  )
}
