import { useEffect } from 'react'
import { useT } from '../i18n/prefs'
import { isLocalMusic } from '../music/local'
import { playerElement } from '../player/element'
import { usePlayer } from '../player/store'
import { isBusy, useRecordings } from '../recording/store'
import { isNight } from './night'
import { soonest, useAlarm } from './store'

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
  const night = usePlayer((s) => isNight(s.track?.url))
  const waiting = useAlarm((s) => soonest(s.alarms) !== null || s.starting > 0)
  const busy = useRecordings(isBusy)
  const interrupted = usePlayer((s) => isNight(s.track?.url) && !s.sounding)
  // With nothing left to wait for or to write, the silence would only drain the battery.
  useEffect(() => {
    if (night && !waiting && !busy) usePlayer.getState().stop()
  }, [night, waiting, busy])

  useEffect(() => {
    const look = () => useAlarm.getState().tick(Date.now())
    /** A call or another app may have stopped the silence: without it there is no night mode. */
    const insist = () => {
      const el = playerElement.current
      if (isNight(usePlayer.getState().track?.url) && el?.paused) void el.play()?.catch(() => {})
    }
    const check = () => (look(), insist())
    look()
    const timer = setInterval(check, EVERY)
    document.addEventListener('visibilitychange', check)
    // Behind a locked screen timers are held back, but the sound that goes on keeps reporting its time.
    const unfollow = usePlayer.subscribe((now, before) => {
      if (now.time !== before.time && isNight(now.track?.url)) look()
    })
    return () => {
      unfollow()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  // A sleeping device runs no timers, so the screen is kept on where the browser allows it.
  useEffect(() => {
    const wake = (navigator as { wakeLock?: { request: (type: 'screen') => Promise<Lock> } }).wakeLock
    // In night mode the sound keeps the app awake, so the screen may rest.
    if (!enabled || !awake || night || !wake) return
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
  }, [enabled, awake, night])
  // A single song would wake nobody once it ends: it starts again until somebody answers.
  const sounding = usePlayer((s) => s.sounding)
  useEffect(() => {
    if (!ringing || !isLocalMusic(ringing.url)) return
    repeat(true)
    return () => repeat(false)
  }, [ringing, sounding])
  if (!ringing) {
    if (!interrupted) return null
    return (
      <div role="status" className="toast">
        <span>{t('nightInterrupted')}</span>
        <button type="button" className="btn" onClick={() => void playerElement.current?.play()?.catch(() => {})}>{t('play')}</button>
      </div>
    )
  }
  return (
    <div role="alert" className="toast">
      <span className="font-semibold">{t('alarm')}: {ringing.title}</span>
      {/* A tap is what browsers ask for when they refuse to start sound on their own. */}
      <button type="button" className="btn" onClick={() => { usePlayer.getState().play({ ...ringing }); void playerElement.current?.play()?.catch(() => {}); dismiss() }}>{t('play')}</button>
      <button type="button" className="btn" onClick={() => { usePlayer.getState().stop(); dismiss() }}>{t('stopAlarm')}</button>
    </div>
  )
}
