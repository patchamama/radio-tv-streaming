// @vitest-environment node
import { webClip } from './webclip'

it('describes a full screen home screen icon that opens the published site', () => {
  const profile = webClip({ url: 'https://x.test/app/?a=1&b=2', label: 'Radio TV', icon: Buffer.from('png') })
  expect(profile).toContain('<string>com.apple.webClip.managed</string>')
  expect(profile).toContain('<string>https://x.test/app/?a=1&amp;b=2</string>')
  expect(profile).toMatch(/<key>FullScreen<\/key>\s*<true\/>/)
  expect(profile).toMatch(/<key>IsRemovable<\/key>\s*<true\/>/)
  expect(profile).toContain(`<data>${Buffer.from('png').toString('base64')}</data>`)
})
