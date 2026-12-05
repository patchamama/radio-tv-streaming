/**
 * Lets sound that is played in place of the player follow its buttons: pause and play, volume, and
 * the mute button, which must silence that sound and never add the one just received to it.
 * `apply` is told how loud to be. Undone when `signal` aborts.
 */
export function followPlayer(context: AudioContext, element: HTMLMediaElement, signal: AbortSignal, rerouted: boolean, apply: (loudness: number) => void) {
  let silenced = false
  let level = element.volume
  const buttons = () => {
    level = element.volume
    if (!element.muted) {
      element.muted = true
      silenced = !silenced
    }
    apply(silenced ? 0 : level)
  }
  // What waits to be played must not go on sounding while the player is paused.
  const pause = () => void context.suspend()
  const play = () => void context.resume()
  apply(level)
  if (!rerouted) element.addEventListener('volumechange', buttons)
  element.addEventListener('pause', pause)
  element.addEventListener('play', play)
  signal.addEventListener('abort', () => {
    element.removeEventListener('volumechange', buttons)
    element.removeEventListener('pause', pause)
    element.removeEventListener('play', play)
  }, { once: true })
}
