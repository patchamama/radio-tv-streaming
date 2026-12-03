// @vitest-environment node
import { useLibrary, alive } from '../../shared/library/store'
import { mergeCatalog } from '../../shared/catalog/merge-catalog'
import type { Source } from '../../shared/types'
import { copyDefaultSources, ensureRepo } from './setup'
import { parseRepo } from './sync'

const account = { repo: 'me/data', token: 't' }
const source: Source = { id: 'dlf', name: 'DLF', kind: 'radio', edition: 'de', category: 'news', url: 'https://x.test', homepage: 'https://x.test' }

function github(routes: Record<string, () => Response>) {
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${url.replace('https://api.github.com', '')}`
    return routes[key]?.() ?? new Response('', { status: 404 })
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

describe('repository setup', () => {
  it('accepts a user address and proposes a data repository', () => {
    expect(parseRepo('https://github.com/me')).toBe('me/radio-tv-streaming-data')
    expect(parseRepo('me/')).toBe('me/radio-tv-streaming-data')
  })
  it('keeps an existing repository', async () => {
    const fetch = github({ 'GET /repos/me/data': () => Response.json({ private: true }) })
    expect(await ensureRepo(account)).toEqual({ created: false, private: true })
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('creates a missing repository as private', async () => {
    const fetch = github({
      'GET /user': () => Response.json({ login: 'Me' }),
      'POST /user/repos': () => Response.json({}, { status: 201 }),
    })
    expect(await ensureRepo(account)).toEqual({ created: true, private: true })
    expect(JSON.parse(fetch.mock.calls.at(-1)![1]!.body as string)).toMatchObject({ name: 'data', private: true, auto_init: true })
  })
  it('creates it in the organization when the owner is not the token user', async () => {
    github({ 'GET /user': () => Response.json({ login: 'someone' }), 'POST /orgs/me/repos': () => Response.json({}, { status: 201 }) })
    await expect(ensureRepo(account)).resolves.toMatchObject({ created: true })
  })
  it('explains a missing permission', async () => {
    github({ 'GET /user': () => Response.json({ login: 'me' }), 'POST /user/repos': () => new Response('', { status: 403 }) })
    await expect(ensureRepo(account)).rejects.toThrow('permission')
  })
})

describe('default sources', () => {
  beforeEach(() => useLibrary.setState({ favorites: {}, bookmarks: {}, sources: {} }))

  it('copies them once, without bringing back deleted ones', () => {
    copyDefaultSources([source])
    expect(alive(useLibrary.getState().sources)).toHaveLength(1)
    useLibrary.getState().remove('sources', 'dlf')
    copyDefaultSources([source])
    expect(alive(useLibrary.getState().sources)).toHaveLength(0)
  })
  it('lets the personal copy replace or hide the default', () => {
    expect(mergeCatalog([source], {})).toEqual([source])
    expect(mergeCatalog([source], { dlf: { ...source, name: 'Mine', updatedAt: 2 } }).map((s) => s.name)).toEqual(['Mine'])
    expect(mergeCatalog([source], { dlf: { ...source, updatedAt: 2, deleted: true } })).toEqual([])
  })
})
