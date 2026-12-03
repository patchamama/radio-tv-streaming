// @vitest-environment node
import { strategy } from './strategy'

const base = 'https://x.test/app/'
it('serves hashed assets from cache, pages and data from network first', () => {
  expect(strategy(`${base}assets/index-abc.js`, base)).toBe('cache-first')
  expect(strategy(base, base)).toBe('network-first')
  expect(strategy(`${base}data/feeds/de.json`, base)).toBe('network-first')
})
it('never caches third parties: credentials and live streams pass through', () => {
  expect(strategy('https://api.github.com/repos/a/b/contents/x', base)).toBe('bypass')
  expect(strategy('https://st01.sslstream.dlf.de/stream.mp3', base)).toBe('bypass')
})
