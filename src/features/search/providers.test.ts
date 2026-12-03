// @vitest-environment node
import { providers } from './providers'

const reply = (body: unknown) => {
  const fn = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body)))
  vi.stubGlobal('fetch', fn)
  return fn
}

describe('search providers', () => {
  it('queries the mediathek with a simple request and maps date and duration', async () => {
    const fetch = reply({ result: { results: [{ channel: 'ARD', topic: 'T', title: 'Klima', description: 'd', timestamp: 1764547200, duration: 3723, url_video: 'https://x.test/v.mp4', url_website: 'https://x.test' }] } })
    const [r] = await providers.mediathek('klima', 'de')
    expect(fetch.mock.calls[0][1]).toMatchObject({ method: 'POST', headers: { 'content-type': 'text/plain' } })
    expect(r).toMatchObject({ title: 'Klima', date: '2025-12-01T00:00:00.000Z', duration: '1:02:03', track: { video: true, live: false } })
  })
  it('maps radio stations with play counts and the edition country', async () => {
    const fetch = reply([{ stationuuid: '1', name: 'Reloj', url_resolved: 'https://x.test/s', country: 'Cuba', clickcount: 12, homepage: '' }])
    const [r] = await providers.radio('reloj', 'es-CU')
    expect(String(fetch.mock.calls[0][0])).toContain('countrycode=CU')
    expect(r).toMatchObject({ title: 'Reloj', plays: 12, track: { live: true } })
  })
  it('maps podcasts with their feed', async () => {
    reply({ results: [{ collectionId: 5, collectionName: 'P', artistName: 'A', feedUrl: 'https://x.test/rss', releaseDate: '2025-12-01T00:00:00Z', trackCount: 3 }] })
    const [r] = await providers.podcasts('p', 'de')
    expect(r).toMatchObject({ title: 'P', feedUrl: 'https://x.test/rss', episodes: 3 })
  })
  it('maps archive.org results with download counts', async () => {
    reply({ response: { docs: [{ identifier: 'abc', title: 'Doc', downloads: 9, mediatype: 'audio', date: '2020-01-01T00:00:00Z' }] } })
    expect((await providers.archive('doc', 'de'))[0]).toMatchObject({ plays: 9, archiveId: 'abc', link: 'https://archive.org/details/abc' })
  })
  it('maps fyyd podcasts with their feed', async () => {
    reply({ data: [{ id: 3, title: 'Easy German', xmlURL: 'https://x.test/rss', htmlURL: 'https://x.test', episode_count: 5, lastpub: '2025-12-01T00:00:00Z' }] })
    expect((await providers.fyyd('easy', 'de'))[0]).toMatchObject({ title: 'Easy German', feedUrl: 'https://x.test/rss', episodes: 5 })
  })
  it('maps gpodder podcasts with subscribers', async () => {
    reply([{ url: 'https://x.test/rss', title: 'Slow German', subscribers: 40, website: 'https://x.test' }])
    expect((await providers.gpodder('slow', 'de'))[0]).toMatchObject({ title: 'Slow German', subscribers: 40 })
  })
})
