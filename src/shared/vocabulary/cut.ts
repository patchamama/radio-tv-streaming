import { AdtsOutputFormat, ALL_FORMATS, BlobSource, BufferTarget, EncodedAudioPacketSource, EncodedPacketSink, Input, Mp3OutputFormat, Mp4OutputFormat, Output } from 'mediabunny'

/** The piece of a sound between two seconds, copied as it was received. `from` is where it really begins. */
export async function cutSound(sound: Blob, start: number, end: number): Promise<{ blob: Blob; from: number }> {
  const input = new Input({ source: new BlobSource(sound), formats: ALL_FORMATS })
  const audio = await input.getPrimaryAudioTrack()
  const codec = await audio?.getCodec()
  const config = await audio?.getDecoderConfig()
  if (!audio || !codec || !config) throw new Error('The sound cannot be read')
  const sink = new EncodedPacketSink(audio)
  const first = (await sink.getPacket(Math.max(0, start))) ?? (await sink.getFirstPacket())
  if (!first || first.timestamp + first.duration < start) throw new Error('There is no sound there')
  const format = codec === 'mp3' ? new Mp3OutputFormat() : codec === 'aac' ? new AdtsOutputFormat() : new Mp4OutputFormat({ fastStart: 'in-memory' })
  const output = new Output({ format, target: new BufferTarget() })
  const packets = new EncodedAudioPacketSource(codec)
  output.addAudioTrack(packets)
  await output.start()
  try {
    let meta: { decoderConfig: AudioDecoderConfig } | undefined = { decoderConfig: config }
    for await (const packet of sink.packets(first)) {
      if (packet.timestamp >= end) break
      await packets.add(packet.clone({ timestamp: packet.timestamp - first.timestamp }), meta)
      meta = undefined
    }
    await output.finalize()
  } catch (error) {
    await output.cancel().catch(() => {})
    throw error
  }
  return { blob: new Blob([output.target.buffer!], { type: format.mimeType }), from: first.timestamp }
}
