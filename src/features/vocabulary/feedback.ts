import { usePrefs } from '../../shared/i18n/prefs'

let context: AudioContext | null = null

/** Notes of a short tune: rising and bright for a right answer, falling and soft for a wrong one. */
export const TUNES = {
  right: { notes: [523.25, 659.25, 783.99, 1046.5], wave: 'triangle' as OscillatorType, step: 0.11 },
  wrong: { notes: [392, 329.63, 261.63], wave: 'sine' as OscillatorType, step: 0.2 },
}

/** What is said with the tune, by language: the first for a right answer, the second for a wrong one. */
export const SAYING: Record<string, [string, string]> = {
  de: ['Super!', 'Schade!'],
  es: ['¡Muy bien!', '¡Qué pena!'],
  en: ['Great!', 'Too bad!'],
  pt: ['Muito bem!', 'Que pena!'],
  fr: ['Super !', 'Dommage !'],
  it: ['Bravo!', 'Peccato!'],
}
const VOICE: Record<string, string> = { de: 'de-DE', es: 'es-ES', en: 'en-GB', pt: 'pt-PT', fr: 'fr-FR', it: 'it-IT' }

/** Plays the tune and says the word for an answer. Silent when the option is off or the browser has no sound for it. */
export function cheer(right: boolean, wordLang = 'de', appLang = 'en') {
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
    const { voice } = usePrefs.getState()
    if (voice === 'off' || typeof speechSynthesis === 'undefined') return
    const lang = voice === 'app' ? appLang : wordLang
    const say = new SpeechSynthesisUtterance(SAYING[lang]?.[right ? 0 : 1] ?? SAYING.en[right ? 0 : 1])
    say.lang = VOICE[lang] ?? VOICE.en
    // After the tune, so the word is not covered by it.
    setTimeout(() => speechSynthesis.speak(say), tune.notes.length * tune.step * 1000)
  } catch {
    // Same: no voice, no word.
  }
}
