/** Sound taken from the transcription, mono at 16 kHz, as a WAV file: every browser can write and play it. */
export function toWav(audio: Float32Array<ArrayBufferLike>): Blob {
  const bytes = new DataView(new ArrayBuffer(44 + audio.length * 2))
  const text = (at: number, value: string) => [...value].forEach((c, i) => bytes.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  bytes.setUint32(4, 36 + audio.length * 2, true)
  text(8, 'WAVEfmt ')
  bytes.setUint32(16, 16, true)
  bytes.setUint16(20, 1, true)
  bytes.setUint16(22, 1, true)
  bytes.setUint32(24, 16_000, true)
  bytes.setUint32(28, 32_000, true)
  bytes.setUint16(32, 2, true)
  bytes.setUint16(34, 16, true)
  text(36, 'data')
  bytes.setUint32(40, audio.length * 2, true)
  audio.forEach((v, i) => bytes.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true))
  return new Blob([bytes.buffer], { type: 'audio/wav' })
}
