import { playerElement } from '../player/element'

/** Stops the card that sounds now. */
let speaker: (() => void) | null = null
/** The player kept waiting meanwhile. */
let waiting: { el: HTMLMediaElement; src: string; interrupted: () => void } | null = null

function letGo() {
  const held = waiting
  waiting = null
  held?.el.removeEventListener('play', held.interrupted)
  return held
}

/**
 * Takes the floor for the sound of a card: the former card stops and the player waits.
 * Answers how to give the floor back, which lets the player go on.
 */
export function takeFloor(stop: () => void) {
  const former = speaker
  speaker = stop
  if (former !== stop) former?.()
  const el = playerElement.current
  if (!waiting && el && !el.paused) {
    el.pause()
    // Started again by the listener, the player has the floor: the card goes quiet.
    const interrupted = () => {
      letGo()
      speaker?.()
      speaker = null
    }
    el.addEventListener('play', interrupted)
    waiting = { el, src: el.src, interrupted }
  }
  return () => {
    if (speaker !== stop) return
    speaker = null
    const held = letGo()
    // Not if something else was put in the player meanwhile.
    if (held && held.el === playerElement.current && held.el.src === held.src) void held.el.play()?.catch(() => {})
  }
}
