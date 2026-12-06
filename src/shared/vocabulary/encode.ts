import { registerMp3Encoder } from '@mediabunny/mp3-encoder'
import { AudioSample, AudioSampleSource, BufferTarget, canEncodeAudio, Mp3OutputFormat, Output } from 'mediabunny'

/** Sound taken from the transcription, mono at 16 kHz, as an MP3. */
export async function encodeMp3(audio: Float32Array<ArrayBuffer>, rate = 16_000): Promise<Blob> {
  // No browser writes MP3 by itself.
  if (!(await canEncodeAudio('mp3'))) registerMp3Encoder()
  const output = new Output({ format: new Mp3OutputFormat(), target: new BufferTarget() })
  const source = new AudioSampleSource({ codec: 'mp3', bitrate: 48_000 })
  output.addAudioTrack(source)
  await output.start()
  const sample = new AudioSample({ data: audio, format: 'f32', numberOfChannels: 1, sampleRate: rate, timestamp: 0 })
  await source.add(sample)
  sample.close()
  await output.finalize()
  return new Blob([output.target.buffer!], { type: 'audio/mpeg' })
}
