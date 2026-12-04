import { useEffect, useRef } from 'react'
import { useT } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { useRecordings } from '../recording/store'
import { isSpotifyUri } from '../spotify-play'
import { isNight, nightTrack } from './night'
import { useAlarm } from './store'

/** How long without a touch counts as left alone. */
const ALONE = 30_000
const TOUCHES = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']

const saving = () => Object.values(useRecordings.getState().items).filter((r) => r.capture === 'on').map((r) => r.id)

/** Whether something is, or may be, making itself heard. */
function heard() {
  const { track, sounding } = usePlayer.getState()
  // Players of other pages do not report their sound, and the silence could stop them.
  return sounding || !!useAlarm.getState().ringing || !!(track && (track.page || isSpotifyUri(track.url))) || !!document.querySelector('iframe')
}

/**
 * Starts night mode by itself while something is being recorded and nothing is heard: once the app
 * is left alone, or at once when it is put away, so that the phone does not stop the recording.
 */
export function useAutoNight() {
  const t = useT()
  const title = t('nightMode')
  const ids = useRecordings((s) => Object.values(s.items).filter((r) => r.capture === 'on').map((r) => r.id).join())
  /** Recordings during which night mode was ended by hand. */
  const declined = useRef(new Set<string>())

  useEffect(
    () =>
      usePlayer.subscribe((now, before) => {
        if (isNight(before.track?.url) && !now.track) for (const id of saving()) declined.current.add(id)
      }),
    [],
  )

  useEffect(() => {
    if (!ids) return
    let touched = Date.now()
    const touch = () => {
      touched = Date.now()
    }
    const begin = () => {
      if (isNight(usePlayer.getState().track?.url) || heard() || saving().every((id) => declined.current.has(id))) return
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
  }, [ids, title])
}
