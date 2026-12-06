import { crossed } from '../../shared/vocabulary/study'

let context: AudioContext | null = null

/** A short high tone, as a mark inside the sound. */
export function beep(pitch = 880, seconds = 0.12) {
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

/** Beeps as the sound reaches the start and the end of a word; answers how to stop watching. */
export function watchWord(audio: HTMLMediaElement, start: number, end: number, mark: (which: 'start' | 'end') => void = (which) => beep(which === 'start' ? 880 : 660)) {
  let before = audio.currentTime
  let frame = 0
  const look = () => {
    const now = audio.currentTime
    // Going back (a sound heard again) starts the marks over.
    if (now < before) before = now
    for (const which of crossed(before, now, start, end)) mark(which)
    before = now
    frame = requestAnimationFrame(look)
  }
  frame = requestAnimationFrame(look)
  return () => cancelAnimationFrame(frame)
}
