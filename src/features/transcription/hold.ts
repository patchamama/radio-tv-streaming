/** Seconds of text a recording starts with ahead of playback; more each time it is caught up. */
const FIRST = 8
const MORE = 4
const MOST = 25
const CAUGHT = 1
/** How long a listener who insisted on playing is left alone. */
const INSISTED = 15_000

/**
 * Keeps playback of a recording behind its text: its file is read ahead on its own, so the player
 * only has to wait. Returns how to say how far the text got, and that it is complete.
 */
export function holdForText(element: HTMLMediaElement, signal: AbortSignal, waiting: (held: boolean) => void) {
  let written = element.currentTime
  let margin = FIRST
  let held = false
  let over = false
  let free = 0
  const release = () => {
    if (!held) return
    held = false
    waiting(false)
    if (element.paused) void element.play()?.catch(() => {})
  }
  const look = () => {
    if (held) {
      if (!element.paused) {
        held = false
        free = Date.now() + INSISTED
        return waiting(false)
      }
      if (written >= element.currentTime + margin) release()
      return
    }
    if (element.paused || Date.now() < free || element.currentTime < written - CAUGHT) return
    // The first wait uses the starting margin; being caught up again asks for more.
    if (written > element.currentTime - CAUGHT && margin < MOST && reached) margin += MORE
    reached = true
    held = true
    element.pause()
    waiting(true)
  }
  let reached = false
  const timer = setInterval(look, 250)
  const done = () => {
    if (over) return
    over = true
    clearInterval(timer)
    release()
  }
  signal.addEventListener('abort', done, { once: true })
  return {
    upTo(seconds: number) {
      written = Math.max(written, seconds)
    },
    done,
  }
}
