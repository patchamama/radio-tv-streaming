import { ALL_FORMATS, BlobSource, BufferTarget, CanvasSource, EncodedAudioPacketSource, EncodedPacketSink, Input, Mp4OutputFormat, Output, QUALITY_MEDIUM } from 'mediabunny'
import type { Track } from '../../shared/types'
import { drawCover } from './cover'

/** The picture never changes: a frame this often is enough, and keeps seeking quick. */
const EVERY = 5

/** An MP4 with the channel's picture and the sound as it was received, without encoding it again. */
export async function makeVideo(sound: Blob, track: Track, progress: (done: number) => void) {
  const input = new Input({ source: new BlobSource(sound), formats: ALL_FORMATS })
  const audio = await input.getPrimaryAudioTrack()
  const codec = await audio?.getCodec()
  const config = await audio?.getDecoderConfig()
  if (!audio || !codec || !config) throw new Error('The sound cannot be read')
  const length = await input.computeDuration()
  const canvas = await drawCover(track)
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() })
  const picture = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_MEDIUM })
  const packets = new EncodedAudioPacketSource(codec)
  output.addVideoTrack(picture)
  output.addAudioTrack(packets)
  await output.start()
  try {
    let shown = 0
    const frames = async (to: number) => {
      for (; shown < Math.min(to, length); shown += EVERY) await picture.add(shown, Math.min(EVERY, length - shown))
    }
    let first = true
    for await (const packet of new EncodedPacketSink(audio).packets()) {
      // Picture and sound go in side by side.
      await frames(packet.timestamp + EVERY)
      await packets.add(packet, first ? { decoderConfig: config } : undefined)
      first = false
      progress(Math.min(1, packet.timestamp / length))
    }
    await frames(length)
    await output.finalize()
  } catch (error) {
    await output.cancel().catch(() => {})
    throw error
  }
  return new Blob([output.target.buffer!], { type: 'video/mp4' })
}
