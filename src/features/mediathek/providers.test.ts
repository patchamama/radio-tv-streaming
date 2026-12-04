import { programDetail } from '../../shared/ard'
import { listSections } from './providers'

const answers: Record<string, unknown> = {}
beforeEach(() => {
  for (const k of Object.keys(answers)) delete answers[k]
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const body = Object.entries(answers).find(([part]) => String(url).includes(part))?.[1]
    return new Response(JSON.stringify(body ?? {}), { status: body ? 200 : 404 })
  }))
})
afterEach(() => vi.unstubAllGlobals())

const item = 'https://api.ardmediathek.de/page-gateway/pages/phoenix/item/abc?embedded=true'

it('reads the ARD library of a station as sections with covers', async () => {
  answers['pages/phoenix/home'] = {
    widgets: [
      { title: 'Empty', teasers: [] },
      { title: 'New videos', teasers: [{ id: 'abc', mediumTitle: 'Report', duration: 376, broadcastedOn: '2026-12-03T15:21:00Z', images: { aspect16x9: { src: 'https://img.test/a?w={width}' } }, links: { target: { href: item } } }] },
    ],
  }
  const [section, ...rest] = await listSections({ type: 'ard', key: 'phoenix' })
  expect(rest).toEqual([])
  expect(section.title).toBe('New videos')
  expect(section.count).toBe(1)
  expect(await section.load()).toEqual([
    { id: 'ard:abc', title: 'Report', cover: 'https://img.test/a?w=480', date: '2026-12-03T15:21:00Z', duration: '6:16', link: 'https://www.ardmediathek.de/video/abc', detail: item },
  ])
})

it('gets the description and a playable video of an ARD programme', async () => {
  answers['item/abc'] = { widgets: [{ synopsis: 'About it', mediaCollection: { embedded: { streams: [{ media: [
    { url: 'https://v.test/m.m3u8', mimeType: 'application/vnd.apple.mpegurl' }, { url: 'https://v.test/v.mp4', mimeType: 'video/mp4' }] }] } } }] }
  expect(await programDetail(item)).toEqual({ description: 'About it', video: 'https://v.test/v.mp4' })
})

it('refuses detail addresses outside the ARD programme service', async () => {
  await expect(programDetail('https://evil.test/x')).rejects.toThrow()
  expect(fetch).not.toHaveBeenCalled()
})

it('reads ARTE pages, leaving out navigation teasers and repeats', async () => {
  const film = { programId: '1-A', title: 'Ukraine', subtitle: 'War', shortDescription: 'A film', durationLabel: '90 Min.', url: 'https://www.arte.tv/de/videos/1-A/x/', mainImage: { url: 'https://img.test/__SIZE__?type=TEXT' } }
  answers['emac/v4/de/web/pages/DOR'] = { zones: [{ content: { data: [{ title: 'History', url: 'https://www.arte.tv/de/videos/geschichte/' }, film] } }, { content: { data: [film] } }] }
  const sections = await listSections({ type: 'arte', key: 'de' })
  expect(await sections[0].load()).toEqual([
    { id: 'arte:1-A', title: 'Ukraine', subtitle: 'War', description: 'A film', cover: 'https://img.test/400x225?type=TEXT', duration: '90 Min.', link: 'https://www.arte.tv/de/videos/1-A/x/' },
  ])
})

it('reads RTVE programmes as plain text', async () => {
  answers['programas/1631/videos'] = { page: { items: [{ id: '9', longTitle: 'Informe', description: '<p>Un <b>reportaje</b> m&aacute;s</p>', imageSEO: 'https://img.test/r.png', htmlUrl: 'https://www.rtve.es/v/9/', publicationDate: '28-11-2026 21:45:00', duration: '61000' }] } }
  const sections = await listSections({ type: 'rtve', key: 'es' })
  expect(await sections[0].load()).toEqual([
    { id: 'rtve:9', title: 'Informe', description: 'Un reportaje más', cover: 'https://img.test/r.png', date: '2026-11-28T21:45:00', duration: '1:01', link: 'https://www.rtve.es/v/9/', embed: 'https://secure-embed.rtve.es/drmn/embed/video/9' },
  ])
})

it('rejects a key that could change the address asked', async () => {
  await expect(listSections({ type: 'ard', key: '../x' })).rejects.toThrow()
})

it('offers a player of ARTE and RTVE for what can be embedded', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(JSON.stringify(String(url).includes('arte')
    ? { zones: [{ content: { data: [{ programId: '120441-000-A', title: 'Film' }, { programId: 'RC-014035', title: 'Series' }] } }] }
    : { page: { items: [{ id: '17335744', title: 'Informe' }] } }))))
  const [arte] = await listSections({ type: 'arte', key: 'de' })
  expect((await arte.load()).map((p) => p.embed)).toEqual(['https://www.arte.tv/embeds/de/120441-000-A?autoplay=true', undefined])
  const [rtve] = await listSections({ type: 'rtve', key: 'es' })
  expect((await rtve.load())[0].embed).toBe('https://secure-embed.rtve.es/drmn/embed/video/17335744')
  vi.unstubAllGlobals()
})

it('reads the ZDF library from MediathekView: the newest and its best known series, without special versions', async () => {
  const show = (title: string, n: number) => ({ topic: 'heute-show', title, timestamp: 1795815000, duration: 125, url_website: 'https://www.zdf.de/video/x', url_video: `https://v.test/${n}.mp4` })
  answers['mediathekviewweb.de/api/query'] = { result: { results: [show('Black Friday', 1), show('Black Friday (Gebärdensprache)', 2), show('Black Friday - Audiodeskription', 3)] } }
  const sections = await listSections({ type: 'mvw', key: 'ZDF' })
  expect(sections.map((s) => s.title)).toContain('heute-show')
  expect(await sections[0].load()).toEqual([
    { id: 'mvw:https://v.test/1.mp4', title: 'Black Friday', subtitle: 'heute-show', date: new Date(1795815000_000).toISOString(), duration: '2:05', link: 'https://www.zdf.de/video/x', video: 'https://v.test/1.mp4' },
  ])
  await sections[1].load()
  expect(JSON.parse(String(vi.mocked(fetch).mock.calls.at(-1)![1]!.body)).queries).toHaveLength(2)
})

it('offers Das Erste and ZDF among the German channels, each with its library', async () => {
  const sources = (await import('../../../public/data/sources.json')).default as { id: string; kind: string; edition: string; library?: { type: string } }[]
  const find = (id: string) => sources.find((s) => s.id === id)
  expect(find('ard-tv')).toMatchObject({ kind: 'tv', edition: 'de', library: { type: 'ard' } })
  expect(find('zdf-tv')).toMatchObject({ kind: 'tv', edition: 'de', library: { type: 'mvw' } })
})
