// @vitest-environment node
import { ALL_FORMATS, BufferSource, Input } from 'mediabunny'
import { cutSound } from './cut'

/** Silent MPEG-1 layer III frames: 128 kbit/s, 44.1 kHz, 1152 samples each. */
const mp3 = (frames: number) => {
  const bytes = new Uint8Array(frames * 417)
  for (let i = 0; i < frames; i++) bytes.set([0xff, 0xfb, 0x90, 0xc4], i * 417)
  return new Blob([bytes], { type: 'audio/mpeg' })
}

it('copies the piece asked for out of a sound, without encoding it again', async () => {
  const piece = await cutSound(mp3(400), 2, 4)
  expect(piece.blob.type).toBe('audio/mpeg')
  expect(piece.from).toBeGreaterThan(1.9)
  expect(piece.from).toBeLessThanOrEqual(2)
  const input = new Input({ source: new BufferSource(await piece.blob.arrayBuffer()), formats: ALL_FORMATS })
  expect(await input.computeDuration()).toBeCloseTo(2, 0)
})

it('says so when there is no sound there', async () => {
  await expect(cutSound(mp3(100), 30, 40)).rejects.toThrow()
})
