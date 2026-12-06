import type { BeepSound } from '../i18n/prefs'

/** How each sound is made: a wave, a pitch for the start of a word and one for its end, how long it lasts and how it fades. */
export interface Tone { wave: OscillatorType; start: number; end: number; seconds: number; volume: number; decay: boolean }

export const TONES: Record<Exclude<BeepSound, 'off'>, Tone> = {
  beep: { wave: 'sine', start: 880, end: 587, seconds: 0.12, volume: 0.15, decay: false },
  soft: { wave: 'triangle', start: 660, end: 440, seconds: 0.18, volume: 0.18, decay: true },
  sharp: { wave: 'square', start: 1200, end: 800, seconds: 0.09, volume: 0.08, decay: false },
  bell: { wave: 'sine', start: 1320, end: 880, seconds: 0.45, volume: 0.2, decay: true },
  click: { wave: 'square', start: 2000, end: 1500, seconds: 0.02, volume: 0.1, decay: false },
}

export const toneOf = (sound: BeepSound) => (sound === 'off' ? null : TONES[sound])

/** Samples of a tone, for sound that is made without a player: the sound kept with a beep in it. */
export function toneSamples(tone: Tone, which: 'start' | 'end', rate: number): Float32Array {
  const length = Math.max(1, Math.round(tone.seconds * rate))
  const pitch = tone[which]
  const out = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const phase = (2 * Math.PI * pitch * i) / rate
    const wave = tone.wave === 'sine' ? Math.sin(phase) : tone.wave === 'square' ? Math.sign(Math.sin(phase)) : (2 / Math.PI) * Math.asin(Math.sin(phase))
    out[i] = wave * tone.volume * (tone.decay ? 1 - i / length : 1)
  }
  return out
}
