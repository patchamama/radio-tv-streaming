// @vitest-environment node
import { imageKind, touchIcon } from './covers'

const png = (w: number, h: number) => {
  const b = Buffer.alloc(32)
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  b.writeUInt32BE(w, 16)
  b.writeUInt32BE(h, 20)
  return b
}

it('measures the pictures it keeps and refuses what is none', () => {
  expect(imageKind(png(180, 180))).toEqual({ ext: 'png', pixels: 32400 })
  expect(imageKind(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 0, 100, 0, 200, 3]))).toEqual({ ext: 'jpg', pixels: 20000 })
  expect(imageKind(Buffer.from('<html></html>'))).toBeNull()
})

it('finds the large icon a page names, and else looks where it usually is', () => {
  expect(touchIcon('<link rel="apple-touch-icon" sizes="180x180" href="/img/a.png">', 'https://x.test/radio/')).toBe('https://x.test/img/a.png')
  expect(touchIcon('<html></html>', 'https://x.test/radio/')).toBe('https://x.test/apple-touch-icon.png')
})
