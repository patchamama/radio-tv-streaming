import type { Track } from '../types'

/** The silence of night mode is played from an address that only exists in this browser. */
export const NIGHT_URL = 'https://night.invalid/'
export const isNight = (url = '') => url === NIGHT_URL

export const nightTrack = (title: string): Track => ({ id: 'rg-night', title, url: NIGHT_URL, live: false })

const RATE = 8000
const SECONDS = 30

/** Noise of the smallest possible size: nothing to hear, yet sound as far as the system is concerned. */
export function quiet(): Blob {
  const samples = new Int16Array(RATE * SECONDS)
  for (let i = 0; i < samples.length; i++) samples[i] = (i * 7919) % 3 - 1
  const head = new DataView(new ArrayBuffer(44))
  const text = (at: number, value: string) => [...value].forEach((c, i) => head.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  head.setUint32(4, 36 + samples.byteLength, true)
  text(8, 'WAVEfmt ')
  head.setUint32(16, 16, true)
  head.setUint16(20, 1, true)
  head.setUint16(22, 1, true)
  head.setUint32(24, RATE, true)
  head.setUint32(28, RATE * 2, true)
  head.setUint16(32, 2, true)
  head.setUint16(34, 16, true)
  text(36, 'data')
  head.setUint32(40, samples.byteLength, true)
  return new Blob([head, samples], { type: 'audio/wav' })
}

let address = ''
/** Made once and ready at hand: phones only let sound start in the very moment of the touch. */
export const quietAddress = () => (address ||= URL.createObjectURL(quiet()))
