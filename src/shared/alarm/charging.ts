import { useEffect, useState } from 'react'

interface Battery extends EventTarget {
  charging: boolean
}

type WithBattery = Navigator & { getBattery?: () => Promise<Battery> }

export const tellsCharging = () => typeof (navigator as WithBattery).getBattery === 'function'

/** Whether the device is plugged in; null where the browser does not tell, as Safari on iPhone. */
export function useCharging(): boolean | null {
  const [charging, setCharging] = useState<boolean | null>(null)
  useEffect(() => {
    let over = false
    let leave = () => {}
    void (navigator as WithBattery).getBattery?.().then((battery) => {
      if (over) return
      const look = () => setCharging(battery.charging)
      look()
      battery.addEventListener('chargingchange', look)
      leave = () => battery.removeEventListener('chargingchange', look)
    }, () => {})
    return () => {
      over = true
      leave()
    }
  }, [])
  return charging
}
