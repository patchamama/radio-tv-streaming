import { useEffect, useRef } from 'react'
import { useT } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { useRecordings } from '../recording/store'
import { isSpotifyUri } from '../spotify-play'
import { LOW, useBattery } from './charging'
import { isNight, nightTrack } from './night'
import { notify } from './notice'
import { useAlarm } from './store'

/** How long without a touch counts as left alone. */
const ALONE = 30_000
const TOUCHES = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']
/** Marks the reasons that only hold while the phone is plugged in. */
const PLUGGED = 'plugged:'

/** Whether something is, or may be, making itself heard. */
function heard() {
  const { track, sounding } = usePlayer.getState()
  // Players of other pages do not report their sound, and the silence could stop them.
  return sounding || !!useAlarm.getState().ringing || !!(track && (track.page || isSpotifyUri(track.url))) || !!document.querySelector('iframe')
}

/**
 * Starts night mode by itself while nothing is heard: while something is being recorded, and, with the
 * phone plugged in, while an alarm waits or a transcript is being written. Once the app is left alone,
 * or at once when it is put away. A low battery ends it.
 */
export function useAutoNight() {
  const t = useT()
  const title = t('nightMode')
  const battery = useBattery()
  const saveBattery = useAlarm((s) => s.saveBattery)
  const weak = saveBattery && !!battery && !battery.charging && battery.level <= LOW
  const percent = Math.round((battery?.level ?? 0) * 100)
  const recordings = useRecordings((s) => Object.values(s.items).filter((r) => r.capture === 'on').map((r) => r.id).join())
  const alarms = useAlarm((s) => (s.autoCharging ? s.alarms.filter((a) => a.enabled).map((a) => `${PLUGGED}${a.id}@${a.next}`).join() : ''))
  const writing = useRecordings((s) => Object.values(s.items).filter((r) => r.capture !== 'on' && r.text === 'on').map((r) => `${PLUGGED}${r.id}`).join())
  const automatic = useAlarm((s) => s.autoCharging)
  const waiting = battery?.charging ? [alarms, automatic ? writing : ''].filter(Boolean).join() : ''
  /** What asks for night mode right now. */
  const reasons = weak ? '' : [recordings, waiting].filter(Boolean).join()
  const current = useRef(reasons)
  useEffect(() => {
    current.current = reasons
  }, [reasons])
  /** Reasons during which night mode was ended by hand. */
  const declined = useRef(new Set<string>())
  /** Whether the night mode now on was started only because the phone is plugged in. */
  const forCable = useRef(false)

  useEffect(
    () =>
      usePlayer.subscribe((now, before) => {
        if (!isNight(before.track?.url) || isNight(now.track?.url)) return
        forCable.current = false
        if (!now.track) for (const reason of current.current.split(',')) declined.current.add(reason)
      }),
    [],
  )

  const cut = t('batteryLow').replace('{percent}', String(percent))
  const tell = useRef(cut)
  useEffect(() => {
    tell.current = cut
  }, [cut])
  const night = usePlayer((s) => isNight(s.track?.url))
  const wasWeak = useRef(false)
  // The battery running low ends any night mode; one started by hand afterwards is respected.
  useEffect(() => {
    const dropped = weak && !wasWeak.current
    wasWeak.current = weak
    if (!weak) return void useAlarm.setState({ drained: null })
    if (!dropped || !night) return
    // Not ended by hand.
    current.current = ''
    forCable.current = false
    usePlayer.getState().stop()
    useAlarm.setState({ drained: tell.current })
    void notify(title, tell.current).catch(() => {})
  }, [weak, night, title])

  // Unplugged, or switched off: the night mode started for the cable goes, and may come back later.
  useEffect(() => {
    if (waiting) return
    for (const reason of declined.current) if (reason.startsWith(PLUGGED)) declined.current.delete(reason)
    if (!forCable.current || Object.values(useRecordings.getState().items).some((r) => r.capture === 'on')) return
    forCable.current = false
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
      forCable.current = open.every((r) => r.startsWith(PLUGGED))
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
