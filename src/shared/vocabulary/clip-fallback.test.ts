import { rememberSound, soundOf } from '../speech/heard-sound'
import { extensionOf, pieceHeard } from './clips'

vi.mock('./encode', () => ({ encodeMp3: async () => { throw new Error('no encoder here') } }))

it('finds the sound of a line whose times were moved', () => {
  rememberSound({ start: 40, end: 42, text: 'Guten Abend zusammen' }, new Float32Array(100))
  expect(soundOf({ start: 12, end: 14, text: 'Guten Abend zusammen' })).toHaveLength(100)
})

it('keeps the sound as WAV where MP3 cannot be written', async () => {
  const line = { start: 50, end: 51, text: 'Bis bald' }
  rememberSound(line, new Float32Array(16_000))
  const piece = await pieceHeard(line)
  expect(piece?.blob.type).toBe('audio/wav')
  expect(piece?.blob.size).toBe(44 + 32_000)
  expect(extensionOf('audio/wav')).toBe('wav')
})
