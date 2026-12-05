import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { isNight } from '../alarm/night'
import { usePrefs } from '../i18n/prefs'
import type { Track } from '../types'
import { usePlayer } from './store'

/** Seconds before each new try; after these, one every half minute. */
const DELAYS = [1, 3, 8, 15]
const THEN = 30
/** About ten minutes of trying while looked at. */
const MOST = 24
/** While hidden something else may be wanted: only a couple of tries. */
const HIDDEN = 2
/** A broadcast that has not moved for this long has lost its connection. */
const STUCK = 15
/** A pause this soon after playing again is meant. */
const MEANT = 10_000
/** A touch on the player this recent explains a pause. */
const TOUCH = 1500

/**
 * Tablets stop the sound on their own now and then. What should be sounding is remembered: a pause nobody asked
 * for, a broadcast that ends or stops moving, starts it again.
 */
export function useKeepPlaying(ref: RefObject<HTMLMediaElement | null>, track: Track, reconnect: () => void) {
  const [resuming, setResuming] = useState(false)
  const broke = useRef<() => boolean>(() => false)
  const again = useRef(reconnect)
  useEffect(() => {
    again.current = reconnect
  })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    /** True from the moment it sounds until somebody asks for silence. */
    let wanted = false
    let asked = false
    let tries = 0
    let touched = -TOUCH
    let resumed = -MEANT
    let timer: ReturnType<typeof setTimeout> | undefined

    const rest = () => {
      clearTimeout(timer)
      timer = undefined
      setResuming(false)
    }
    const letBe = () => {
      wanted = false
      rest()
    }
    const attempt = () => {
      timer = undefined
      if (!wanted) return
      tries++
      usePlayer.setState({ autoplay: true })
      // The next try is set first: sounding again cancels it.
      const broken = !el.paused || el.ended || !!el.error
      later()
      // The first time the sound is simply asked to go on; a broadcast that does not is connected again.
      if (track.live && (tries > 1 || broken)) again.current()
      else void el.play()?.catch(() => {})
    }
    function later() {
      if (timer || !wanted || !usePrefs.getState().keepPlaying) return
      if (tries >= MOST) return letBe()
      if (document.visibilityState === 'hidden' && tries >= HIDDEN) return
      setResuming(true)
      timer = setTimeout(attempt, (DELAYS[tries] ?? THEN) * 1000)
    }

    // Everything in the app that pauses goes through here; the system and the player's own buttons do not.
    el.pause = () => {
      asked = true
      letBe()
      HTMLMediaElement.prototype.pause.call(el)
    }
    const onPlaying = () => {
      if (timer) resumed = Date.now()
      wanted = true
      asked = false
      tries = 0
      rest()
    }
    const onPause = () => {
      if (el.ended) return
      // The browser's own buttons report no touch, but the listener having just acted is known.
      const acted = Date.now() - touched < TOUCH || !!navigator.userActivation?.isActive
      if (asked || acted || Date.now() - resumed < MEANT) return letBe()
      later()
    }
    const onEnded = () => {
      if (track.live) later()
      else letBe()
    }
    const onTouch = () => {
      touched = Date.now()
    }
    const onBack = () => {
      if (document.visibilityState === 'hidden' || !wanted || !el.paused) return
      rest()
      tries = 0
      later()
    }
    broke.current = () => {
      if (!wanted || !track.live || !usePrefs.getState().keepPlaying) return false
      later()
      return true
    }

    let place = -1
    let still = 0
    const watch = setInterval(() => {
      // The silence of night mode is a short loop: it seems not to move.
      if (!track.live || isNight(track.url) || !wanted || el.paused || timer) {
        still = 0
        return
      }
      still = el.currentTime === place ? still + 1 : 0
      place = el.currentTime
      if (still < STUCK) return
      still = 0
      later()
    }, 1000)

    const touches = ['pointerdown', 'touchstart', 'keydown']
    for (const type of touches) el.addEventListener(type, onTouch)
    el.addEventListener('playing', onPlaying)
    el.addEventListener('pause', onPause)
    el.addEventListener('ended', onEnded)
    document.addEventListener('visibilitychange', onBack)
    window.addEventListener('online', onBack)
    return () => {
      clearInterval(watch)
      rest()
      Reflect.deleteProperty(el, 'pause')
      for (const type of touches) el.removeEventListener(type, onTouch)
      el.removeEventListener('playing', onPlaying)
      el.removeEventListener('pause', onPause)
      el.removeEventListener('ended', onEnded)
      document.removeEventListener('visibilitychange', onBack)
      window.removeEventListener('online', onBack)
      broke.current = () => false
    }
  }, [ref, track])

  /** To be asked first when the element reports an error: true when it is being taken care of. */
  return { resuming, recovers: useCallback(() => broke.current(), []) }
}
