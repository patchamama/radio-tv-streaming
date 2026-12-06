import { toWav } from './wav'
import { indexOfWord } from './study'
import type { Entry } from './store'
import { toneOf, toneSamples } from './beep-sounds'
import type { BeepSound } from '../i18n/prefs'

export const RATE = 16_000

/**
 * The sentence with a beep as the word begins and another as it ends, each followed by `pause` seconds of silence:
 * what practice does while listening, kept in a sound that anyone can play. With no beep chosen the sound is left as it was.
 */
export function beepedSamples(audio: Float32Array, start: number, end: number, sound: BeepSound, pause: number, rate = RATE): Float32Array {
  const tone = toneOf(sound)
  if (!tone) return audio
  const at = (seconds: number) => Math.min(audio.length, Math.max(0, Math.round(seconds * rate)))
  const silence = new Float32Array(Math.round(Math.max(0, pause) * rate))
  const parts = [audio.subarray(0, at(start)), toneSamples(tone, 'start', rate), silence, audio.subarray(at(start), at(end)), toneSamples(tone, 'end', rate), silence, audio.subarray(at(end))]
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0))
  let offset = 0
  for (const p of parts) {
    out.set(p, offset)
    offset += p.length
  }
  return out
}

/** The WAV of a word's sound with its beeps, or null when it cannot be made: no timed word, or no way to read the sound here. */
export async function beepedClip(entry: Entry, clip: Blob, sound: BeepSound, pause: number): Promise<Blob | null> {
  const words = entry.clip?.words
  const at = indexOfWord(words, entry.word)
  if (!words || at < 0 || sound === 'off' || typeof AudioContext === 'undefined') return null
  const context = new AudioContext({ sampleRate: RATE })
  try {
    const decoded = await context.decodeAudioData(await clip.arrayBuffer())
    const mono = new Float32Array(decoded.length)
    for (let c = 0; c < decoded.numberOfChannels; c++) decoded.getChannelData(c).forEach((v, i) => (mono[i] += v / decoded.numberOfChannels))
    return toWav(beepedSamples(mono, words[at].start, words[at].end, sound, pause, decoded.sampleRate))
  } catch {
    return null
  } finally {
    void context.close().catch(() => {})
  }
}
