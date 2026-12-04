import { useEffect, useRef } from 'react'
import { useT } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { isBusy, useRecordings } from '../recording/store'
import { isSpotifyUri } from '../spotify-play'
import { useCharging } from './charging'
import { isNight, nightTrack } from './night'
import { useAlarm } from './store'

/** How long without a touch counts as left alone. */
const ALONE = 30_000
const TOUCHES = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']
const ALARM = 'alarm:'

/** Whether something is, or may be, making itself heard. */
function heard() {
  const { track, sounding } = usePlayer.getState()
  // Players of other pages do not report their sound, and the silence could stop them.
  return sounding || !!useAlarm.getState().ringing || !!(track && (track.page || isSpotifyUri(track.url))) || !!document.querySelector('iframe')
}

/**
 * Starts night mode by itself while nothing is heard: while something is being recorded, and while an
 * alarm waits with the phone plugged in. Once the app is left alone, or at once when it is put away.
 */
export function useAutoNight() {
  const t = useT()
  const title = t('nightMode')
  const charging = useCharging()
  const recordings = useRecordings((s) => Object.values(s.items).filter((r) => r.capture === 'on').map((r) => r.id).join())
  const alarms = useAlarm((s) => (s.autoCharging ? s.alarms.filter((a) => a.enabled).map((a) => `${ALARM}${a.id}@${a.next}`).join() : ''))
  const waiting = charging ? alarms : ''
  /** What asks for night mode right now. */
  const reasons = [recordings, waiting].filter(Boolean).join()
  const current = useRef(reasons)
  useEffect(() => {
    current.current = reasons
  }, [reasons])
  /** Reasons during which night mode was ended by hand. */
  const declined = useRef(new Set<string>())
  /** Whether the night mode now on was started for an alarm alone. */
  const forAlarm = useRef(false)

  useEffect(
    () =>
      usePlayer.subscribe((now, before) => {
        if (!isNight(before.track?.url) || isNight(now.track?.url)) return
        forAlarm.current = false
        if (!now.track) for (const reason of current.current.split(',')) declined.current.add(reason)
      }),
    [],
  )

  // Unplugged, or switched off: the night mode started for the alarm goes, and may come back later.
  useEffect(() => {
    if (waiting) return
    for (const reason of declined.current) if (reason.startsWith(ALARM)) declined.current.delete(reason)
    if (!forAlarm.current || isBusy(useRecordings.getState())) return
    forAlarm.current = false
    if (isNight(usePlayer.getState().track?.url)) {
      // Not ended by hand.
      current.current = ''
      usePlayer.getState().stop()
    }
  }, [waiting])

  useEffect(() => {
    if (!reasons) return
    let touched = Date.now()
    const touch = () => {
      touched = Date.now()
    }
    const begin = () => {
      const open = reasons.split(',').filter((r) => !declined.current.has(r))
      if (!open.length || isNight(usePlayer.getState().track?.url) || heard()) return
      forAlarm.current = open.every((r) => r.startsWith(ALARM))
      usePlayer.getState().play(nightTrack(title), 0)
    }
    const idle = setInterval(() => {
      if (Date.now() - touched >= ALONE) begin()
    }, 1000)
    const away = () => {
      if (document.visibilityState === 'hidden') begin()
    }
    for (const name of TOUCHES) window.addEventListener(name, touch, { capture: true, passive: true })
    document.addEventListener('visibilitychange', away)
    return () => {
      clearInterval(idle)
      for (const name of TOUCHES) window.removeEventListener(name, touch, { capture: true })
      document.removeEventListener('visibilitychange', away)
    }
  }, [reasons, title])
}
