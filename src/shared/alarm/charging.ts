import { useEffect, useState } from 'react'

interface Battery extends EventTarget {
  charging: boolean
  /** From 0 to 1. */
  level: number
}

type WithBattery = Navigator & { getBattery?: () => Promise<Battery> }

/** At this charge or below, unplugged, the battery is worth saving. */
export const LOW = 0.2

export const tellsCharging = () => typeof (navigator as WithBattery).getBattery === 'function'

/** Charge and cable of the device; null where the browser does not tell, as Safari on iPhone. */
export function useBattery(): { charging: boolean; level: number } | null {
  const [state, setState] = useState<{ charging: boolean; level: number } | null>(null)
  useEffect(() => {
    let over = false
    let leave = () => {}
    void (navigator as WithBattery).getBattery?.().then((battery) => {
      if (over) return
      const look = () => setState({ charging: battery.charging, level: battery.level })
      look()
      const events = ['chargingchange', 'levelchange']
      for (const name of events) battery.addEventListener(name, look)
      leave = () => events.forEach((name) => battery.removeEventListener(name, look))
    }, () => {})
    return () => {
      over = true
      leave()
    }
  }, [])
  return state
}
