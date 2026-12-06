import { crossed } from '../../shared/vocabulary/study'

/** How long a beep lasts, in seconds. */
export const BEEP = 0.12

let context: AudioContext | null = null

/** A short tone, as a mark inside the sound. */
export function beep(pitch = 880, seconds = BEEP) {
  try {
    context ??= new AudioContext()
    const tone = context.createOscillator()
    const volume = context.createGain()
    tone.frequency.value = pitch
    volume.gain.value = 0.15
    tone.connect(volume).connect(context.destination)
    tone.start()
    tone.stop(context.currentTime + seconds)
  } catch {
    // A browser without sound tones plays the sentence without them.
  }
}

type Mark = 'start' | 'end'
const PITCH: Record<Mark, number> = { start: 880, end: 587 }

/**
 * Beeps as the sound reaches the start and the end of a word. The sentence waits while each beep sounds and `pause` seconds
 * after it, so the two marks are heard apart from each other and from the words. Answers how to stop watching.
 */
export function watchWord(audio: HTMLMediaElement, start: number, end: number, pause: number, mark: (which: Mark) => void = (which) => beep(PITCH[which])) {
  let before = audio.currentTime
  let frame = 0
  let resume: ReturnType<typeof setTimeout> | undefined
  const look = () => {
    const now = audio.currentTime
    // Going back (a sound heard again) starts the marks over.
    if (now < before) before = now
    const [which] = crossed(before, now, start, end)
    if (which) {
      // One mark at a time: the other, if it was passed too, is met again once the sound goes on.
      before = which === 'start' ? start : end
      audio.pause()
      mark(which)
      resume = setTimeout(() => void audio.play()?.catch(() => {}), (BEEP + Math.max(0, pause)) * 1000)
    } else before = now
    frame = requestAnimationFrame(look)
  }
  frame = requestAnimationFrame(look)
  return () => {
    cancelAnimationFrame(frame)
    clearTimeout(resume)
  }
}
