import { listSections, programDetail } from './providers'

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
