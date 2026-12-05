// @vitest-environment node
import { fetchSlots } from './now-playing'

afterEach(() => vi.unstubAllGlobals())

it('reads the on air title in the alphabet the station writes it in', async () => {
  const latin = Uint8Array.from('Stadtgespräch mit Julia Schöning', (c) => c.charCodeAt(0))
  vi.stubGlobal('fetch', async () => new Response(latin, { headers: { 'content-type': 'text/plain; charset=iso-8859-1' } }))
  expect((await fetchSlots({ type: 'wdr', key: 'wdr5' }))[0].title).toBe('Stadtgespräch mit Julia Schöning')
})
