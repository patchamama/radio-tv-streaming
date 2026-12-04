/** Seconds the sound starts late, and the most it may be. */
export const SHORTEST = 8
export const LONGEST = 60
/** Extra room taken each time, so that one slow line does not mean lengthening again at the next. */
const ROOM = 2

/** The delay to use after a line arrived `late` seconds after its sound was heard. */
export const nextDelay = (delay: number, late: number) => (late > 0 ? Math.min(LONGEST, Math.ceil(delay + late + ROOM)) : delay)

export interface Delay {
  /** Seconds of delay while the sound is being delayed; null otherwise. */
  readonly seconds: number | null
  /**
   * Plays what `source` copies from the player, late, in place of the player itself. `rerouted` says
   * that the player only sounds through the copy, as in Safari.
   */
  attach: (context: AudioContext, source: AudioNode, element: HTMLMediaElement, signal: AbortSignal, rerouted: boolean) => void
  set: (seconds: number) => void
  /** Silences the delayed sound while something else is being played. */
  quiet: (quiet: boolean) => void
}

/** A delay line between the text, which is written from the sound as it arrives, and the ear. */
export function createDelay(start: number, changed: (seconds: number | null) => void): Delay {
  let wanted = start
  let line: DelayNode | null = null
  let volume: GainNode | null = null
  /** The delayed sound follows the buttons of the player, which itself stays silent. */
  let silenced = false
  let quieted = false
  let level = 1
  const apply = () => {
    if (volume) volume.gain.value = silenced || quieted ? 0 : level
  }
  return {
    get seconds() {
      return line ? wanted : null
    },
    attach(context, source, element, signal, rerouted) {
      if (signal.aborted) return
      const own = (line = context.createDelay(LONGEST + 1))
      own.delayTime.value = wanted
      volume = context.createGain()
      source.connect(own)
      own.connect(volume)
      volume.connect(context.destination)
      if (rerouted) source.disconnect(context.destination)
      else element.muted = true
      // What waits in the delay must not go on sounding while the player is paused.
      const pause = () => void context.suspend()
      const play = () => void context.resume()
      const buttons = () => {
        level = element.volume
        // Unmuting would add the sound as it arrives to the delayed one: the press is meant for the latter.
        if (!element.muted) {
          element.muted = true
          silenced = !silenced
        }
        apply()
      }
      level = element.volume
      silenced = false
      apply()
      if (!rerouted) element.addEventListener('volumechange', buttons)
      element.addEventListener('pause', pause)
      element.addEventListener('play', play)
      const out = volume
      signal.addEventListener('abort', () => {
        element.removeEventListener('volumechange', buttons)
        element.removeEventListener('pause', pause)
        element.removeEventListener('play', play)
        source.disconnect(own)
        out.disconnect()
        if (rerouted) source.connect(context.destination)
        else element.muted = false
        void context.resume()
        line = volume = null
        changed(null)
      }, { once: true })
      changed(wanted)
    },
    set(seconds) {
      wanted = seconds
      if (!line) return
      line.delayTime.value = seconds
      changed(seconds)
    },
    quiet(quiet) {
      quieted = quiet
      apply()
    },
  }
}
