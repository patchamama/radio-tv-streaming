import { useEffect, useRef, useState } from 'react'
import { playerElement } from '../player/element'
import type { Line } from './session'

/** How often the transcript looks for the next word. */
const TICK = 60
/** Words are shown a moment before they are heard, so the eye is not behind the ear. */
const AHEAD = 0.3

export const wordsOf = (text: string) => text.split(/\s+/).filter(Boolean)

/**
 * How many words should be visible at `now` seconds of playback; all of them without playback to follow.
 * The model times whole lines only, so each word gets a share of its line by length.
 */
export function dueWords(lines: Line[], now: number | null): number {
  let due = 0
  for (const line of lines) {
    const words = wordsOf(line.text)
    const letters = words.reduce((sum, w) => sum + w.length + 1, 0)
    let before = 0
    for (const word of words) {
      if (now !== null && line.start + ((line.end - line.start) * before) / letters > now + AHEAD) return due
      before += word.length + 1
      due++
    }
  }
  return due
}

/** Milliseconds between two words: unhurried, quicker the more are waiting. */
export const pace = (waiting: number) => Math.max(60, Math.min(350, 2500 / Math.max(1, waiting)))

/** The lines as far as `count` words reach. */
export function shownLines(lines: Line[], count: number): Line[] {
  const shown: Line[] = []
  let left = count
  for (const line of lines) {
    if (left <= 0) break
    const words = wordsOf(line.text)
    shown.push(left >= words.length ? line : { ...line, text: words.slice(0, left).join(' ') })
    left -= words.length
  }
  return shown
}

/** The last line that has started at `now`; -1 before the first. */
export const currentLine = (lines: Line[], now: number) => lines.findLastIndex((l) => l.start <= now + AHEAD)

/** Where the player is, when it is playing or has played something. */
const playing = (lag = 0) => {
  const el = playerElement.current
  return el && (!el.paused || el.currentTime > 0) ? el.currentTime - lag : null
}

/**
 * Lets the transcript come out word by word. With `follow`, words wait for playback to reach them;
 * otherwise (live sound, whose lines arrive after being heard) they come as they are recognized.
 */
export function useWordFlow(lines: Line[], follow: boolean, lag = 0, clock?: () => number | null): number {
  const [count, setCount] = useState(0)
  const shown = useRef({ count: 0, at: 0 })
  useEffect(() => {
    if (!lines.length) {
      shown.current = { count: 0, at: 0 }
      return
    }
    const step = () => {
      const state = shown.current
      const waiting = dueWords(lines, follow ? (clock ? clock() : playing(lag)) : null) - state.count
      if (waiting <= 0 || Date.now() - state.at < pace(waiting)) return
      state.count++
      state.at = Date.now()
      setCount(state.count)
    }
    step()
    const timer = setInterval(step, TICK)
    return () => clearInterval(timer)
  }, [lines, follow, lag, clock])
  return lines.length ? count : 0
}

/** The line being heard, looked at while a finished transcript is on screen. */
export function useHeardLine(lines: Line[], active: boolean): number {
  const [at, setAt] = useState(-1)
  useEffect(() => {
    if (!active) return
    const look = () => {
      const now = playing()
      setAt(now === null ? -1 : currentLine(lines, now))
    }
    look()
    const timer = setInterval(look, 250)
    return () => clearInterval(timer)
  }, [lines, active])
  return active ? at : -1
}
