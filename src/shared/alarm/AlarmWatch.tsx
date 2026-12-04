import { useEffect } from 'react'
import { useT } from '../i18n/prefs'
import { isLocalMusic } from '../music/local'
import { playerElement } from '../player/element'
import { usePlayer } from '../player/store'
import { useAlarm } from './store'

const EVERY = 5000

const repeat = (loop: boolean) => {
  if (playerElement.current) playerElement.current.loop = loop
}

interface Lock {
  release: () => Promise<void>
}

/** Watches the clock while the app is open, and shows what to do when the alarm rings. */
export function AlarmWatch() {
  const t = useT()
  const { ringing, awake, dismiss } = useAlarm()
  const enabled = useAlarm((s) => s.alarms.some((a) => a.enabled))
  useEffect(() => {
    const look = () => useAlarm.getState().tick(Date.now())
    look()
    const timer = setInterval(look, EVERY)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [])
  // A sleeping device runs no timers, so the screen is kept on where the browser allows it.
  useEffect(() => {
    const wake = (navigator as { wakeLock?: { request: (type: 'screen') => Promise<Lock> } }).wakeLock
    if (!enabled || !awake || !wake) return
    let lock: Lock | null = null
    let over = false
    const ask = () => {
      if (document.visibilityState !== 'visible') return
      void wake.request('screen').then((got) => {
        if (over) void got.release()
        else lock = got
      }, () => {})
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      over = true
      document.removeEventListener('visibilitychange', ask)
      void lock?.release()
    }
  }, [enabled, awake])
  // A single song would wake nobody once it ends: it starts again until somebody answers.
  const sounding = usePlayer((s) => s.sounding)
  useEffect(() => {
    if (!ringing || !isLocalMusic(ringing.url)) return
    repeat(true)
    return () => repeat(false)
  }, [ringing, sounding])
  if (!ringing) return null
  return (
    <div role="alert" className="toast">
      <span className="font-semibold">{t('alarm')}: {ringing.title}</span>
      {/* A tap is what browsers ask for when they refuse to start sound on their own. */}
      <button type="button" className="btn" onClick={() => { usePlayer.getState().play({ ...ringing }); void playerElement.current?.play()?.catch(() => {}); dismiss() }}>{t('play')}</button>
      <button type="button" className="btn" onClick={() => { usePlayer.getState().stop(); dismiss() }}>{t('stopAlarm')}</button>
    </div>
  )
}
