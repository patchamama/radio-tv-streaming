import { usePrefs } from '../../shared/i18n/prefs'

let context: AudioContext | null = null

/** Notes of a short tune: rising and bright for a right answer, falling and soft for a wrong one. */
export const TUNES = {
  right: { notes: [523.25, 659.25, 783.99, 1046.5], wave: 'triangle' as OscillatorType, step: 0.11 },
  wrong: { notes: [392, 329.63, 261.63], wave: 'sine' as OscillatorType, step: 0.2 },
}

/** What is said with the tune, in German: the words the owl's students know. */
export const SAYING = { right: 'Super!', wrong: 'Schade!' } as const

/** Plays the tune and says the word for an answer. Silent when the option is off or the browser has no sound for it. */
export function cheer(right: boolean) {
  if (!usePrefs.getState().feedback) return
  const tune = TUNES[right ? 'right' : 'wrong']
  try {
    context ??= new AudioContext()
    tune.notes.forEach((pitch, i) => {
      const at = context!.currentTime + i * tune.step
      const wave = context!.createOscillator()
      const volume = context!.createGain()
      wave.type = tune.wave
      wave.frequency.value = pitch
      volume.gain.setValueAtTime(0.16, at)
      volume.gain.linearRampToValueAtTime(0, at + tune.step * 1.6)
      wave.connect(volume).connect(context!.destination)
      wave.start(at)
      wave.stop(at + tune.step * 1.6)
    })
  } catch {
    // Without tones the answer still shows.
  }
  try {
    if (typeof speechSynthesis === 'undefined') return
    const say = new SpeechSynthesisUtterance(SAYING[right ? 'right' : 'wrong'])
    say.lang = 'de-DE'
    // After the tune, so the word is not covered by it.
    setTimeout(() => speechSynthesis.speak(say), tune.notes.length * tune.step * 1000)
  } catch {
    // Same: no voice, no word.
  }
}
