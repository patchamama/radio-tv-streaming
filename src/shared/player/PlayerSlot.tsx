import { useEffect, useRef } from 'react'
import { usePrefs } from '../i18n/prefs'
import { addSlot, removeSlot } from './slot'

/** Where a playing card shows the player, when that is chosen. */
export function PlayerSlot() {
  const wanted = usePrefs((s) => s.playerInCard)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const slot = ref.current
    if (!slot) return
    addSlot(slot)
    return () => removeSlot(slot)
  }, [wanted])
  return wanted ? <div ref={ref} data-player-slot className="my-2 w-full" /> : null
}
