import { usePrefs } from '../../shared/i18n/prefs'
import { crossed } from '../../shared/vocabulary/study'
import { toneOf, type Tone } from '../../shared/vocabulary/beep-sounds'

let context: AudioContext | null = null

/** Makes the sound of beeps ready as a button is pressed: where sound needs a touch (iPad, iPhone) it would stay mute if it began later. */
export function wakeBeeps() {
  try {
    context ??= new AudioContext()
    void context.resume()
  } catch {
    // No sound tones, no beeps.
  }
}

/** The tone of the sound chosen, made once as the sound goes; nothing when beeps are off. */
export function beep(which: 'start' | 'end', tone: Tone | null = toneOf(usePrefs.getState().beepSound)) {
  if (!tone) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
    const wave = context.createOscillator()
    const volume = context.createGain()
    wave.type = tone.wave
    wave.frequency.value = tone[which]
    volume.gain.setValueAtTime(tone.volume, context.currentTime)
    if (tone.decay) volume.gain.linearRampToValueAtTime(0, context.currentTime + tone.seconds)
    wave.connect(volume).connect(context.destination)
    wave.start()
    wave.stop(context.currentTime + tone.seconds)
  } catch {
    // A browser without sound tones plays the sentence without them.
  }
}

type Mark = 'start' | 'end'

/** The marks fall a little early at the start and a little late at the end: the sound goes on for a moment after the sentence is stopped, and the times of the words are not exact. */
export const LEAD = 0.25
export const TAIL = 0.12

/**
 * Beeps as the sound reaches the start and the end of a word. The sentence waits while each beep sounds and `pause` seconds
 * after it, so the two marks are heard apart from each other and from the words. Answers how to stop watching.
 */
export function watchWord(audio: HTMLMediaElement, start: number, end: number, pause: number, mark: (which: Mark) => void = (which) => beep(which)) {
  const tone = toneOf(usePrefs.getState().beepSound)
  // With no beep chosen the sentence goes on without stopping.
  if (!tone) return () => {}
  const from = Math.max(0, start - LEAD)
  const to = end + TAIL
  let before = audio.currentTime
  let frame = 0
  let resume: ReturnType<typeof setTimeout> | undefined
  const look = () => {
    const now = audio.currentTime
    // Going back (a sound heard again) starts the marks over.
    if (now < before) before = now
    const [which] = crossed(before, now, from, to)
    if (which) {
      // One mark at a time: the other, if it was passed too, is met again once the sound goes on.
      before = which === 'start' ? from : to
      audio.pause()
      mark(which)
      resume = setTimeout(() => void audio.play()?.catch(() => {}), (tone.seconds + Math.max(0, pause)) * 1000)
    } else before = now
    frame = requestAnimationFrame(look)
  }
  frame = requestAnimationFrame(look)
  return () => {
    cancelAnimationFrame(frame)
    clearTimeout(resume)
  }
}
