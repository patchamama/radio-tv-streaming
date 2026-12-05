import { create } from 'zustand'
import { isNight } from '../alarm/night'
import { isSpotifyUri } from '../spotify-play'
import type { Track } from '../types'
import { playerElement } from './element'
import { isFramed } from './framed'
import { usePlayer } from './store'

const KEY = 'rg-carry-on'
/** Longer than this and the page was not reloaded by the update that noted it. */
const FRESH = 2 * 60_000

/** The address of a sound that was asked to go on and has not been heard yet. */
export const useCarry = create<{ waiting: string | null }>(() => ({ waiting: null }))

/** Notes what is sounding, before the app reloads itself. */
export function rememberPlaying() {
  const { track, sounding, autoplay, time } = usePlayer.getState()
  // The players of other pages do not tell whether they sound: being asked to play is all there is.
  const going = !!track && !isNight(track.url) && (sounding || (autoplay && (isFramed(track) || isSpotifyUri(track.url))))
  try {
    if (!going) return sessionStorage.removeItem(KEY)
    const at = track.live ? undefined : Math.floor(playerElement.current?.currentTime || time)
    sessionStorage.setItem(KEY, JSON.stringify({ track, at, when: Date.now() }))
  } catch (error) {
    console.warn('What is playing could not be noted:', error)
  }
}

/** Starts again what was sounding when the app reloaded itself. */
export function carryOn() {
  try {
    const note = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    if (!note) return
    const { track, at, when } = JSON.parse(note) as { track: Track; at?: number; when: number }
    if (Date.now() - when > FRESH) return
    usePlayer.getState().play(track, at)
    if (!isFramed(track) && !isSpotifyUri(track.url)) useCarry.setState({ waiting: track.url })
  } catch (error) {
    console.warn('What was playing could not be taken up again:', error)
  }
}
