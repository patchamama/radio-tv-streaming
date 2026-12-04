// @vitest-environment node
import { mergeCatalog } from '../../shared/catalog/merge-catalog'
import type { Source } from '../../shared/types'
import { parseSources, readSources } from './source-repo'

const good: Source = { id: 'a', name: 'A', kind: 'radio', edition: 'de', category: 'news', url: 'https://a.test/s', homepage: 'https://a.test/' }
const file = (data: unknown) => Response.json({ content: Buffer.from(JSON.stringify(data)).toString('base64') })

it('accepts both file shapes and drops unsafe or incomplete entries', () => {
  expect(parseSources([good, { ...good, id: 'b', url: 'javascript:alert(1)' }, { id: 'c' }, null])).toEqual([good])
  expect(parseSources({ a: { ...good, updatedAt: 1 }, d: { ...good, id: 'd', deleted: true, updatedAt: 1 } }).map((s) => s.id)).toEqual(['a'])
})

it('reads a public repository without a token and a private one with it', async () => {
  const fetch = vi.fn(async (url: string, _init?: RequestInit) => (url.endsWith('/sources.json') ? file([good]) : new Response('', { status: 404 })))
  vi.stubGlobal('fetch', fetch)
  await expect(readSources({ repo: 'me/list', token: '' })).resolves.toEqual([good])
  expect(fetch.mock.calls[0][1]!.headers).not.toHaveProperty('authorization')
  await readSources({ repo: 'me/list', token: 'secret' })
  expect(fetch.mock.calls.at(-1)![1]!.headers).toHaveProperty('authorization', 'Bearer secret')
})

it('explains a repository without sources', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
  await expect(readSources({ repo: 'me/empty', token: '' })).rejects.toThrow('No sources')
})

it('adds sources from several repositories without replacing the existing ones', () => {
  const merged = mergeCatalog([good], {}, { one: [{ ...good, name: 'Hijack' }, { ...good, id: 'x', url: 'https://x.test/' }], two: [{ ...good, id: 'x' }, { ...good, id: 'y', url: 'https://y.test/' }] })
  expect(merged.map((s) => s.id)).toEqual(['a', 'x', 'y'])
  expect(merged[0].name).toBe('A')
})

it('keeps a media library only with a known provider and a plain key', () => {
  const tv = { id: 't', name: 'T', kind: 'tv', edition: 'de', category: 'news', url: 'https://x.test/', homepage: 'https://x.test/' }
  expect(parseSources([{ ...tv, library: { type: 'ard', key: 'phoenix' } }])).toHaveLength(1)
  expect(parseSources([{ ...tv, library: { type: 'ard', key: '../x' } }, { ...tv, library: { type: 'web', key: 'a' } }])).toHaveLength(0)
})

it('keeps a video list only with well formed entries', () => {
  const base = { id: 'l', name: 'L', kind: 'audiobook', edition: 'de', category: 'learning', url: 'https://x.test/', homepage: 'https://x.test/', library: { type: 'list', key: 'PLx' } }
  expect(parseSources([{ ...base, items: [{ videoId: 'abcdefghijk', title: 'A', duration: 5 }] }])).toHaveLength(1)
  expect(parseSources([{ ...base, items: [{ videoId: 'x"onload', title: 'A' }] }, { ...base, items: 'no' }, { ...base, items: [{ videoId: 'abcdefghijk' }] }])).toHaveLength(0)
})

it('keeps video indexes only when well formed', () => {
  const base = { id: 'l', name: 'L', kind: 'audiobook', edition: 'de', category: 'learning', url: 'https://x.test/', homepage: 'https://x.test/' }
  const video = (chapters: unknown) => ({ ...base, items: [{ videoId: 'abcdefghijk', title: 'A', chapters }] })
  expect(parseSources([video([{ time: 0, title: 'a' }])])).toHaveLength(1)
  expect(parseSources([video('x'), video([{ time: '0', title: 'a' }]), video([{ time: -1, title: 'a' }])])).toHaveLength(0)
})
