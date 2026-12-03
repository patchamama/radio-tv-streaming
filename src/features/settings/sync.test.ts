// @vitest-environment node
import { parseRepo, syncFile } from './sync'

const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64')
const unb64 = (s: string) => JSON.parse(Buffer.from(s, 'base64').toString())
const account = { repo: 'me/data', token: 't' }

describe('parseRepo', () => {
  it('accepts URLs and owner/name', () => {
    expect(parseRepo('https://github.com/me/data.git')).toBe('me/data')
    expect(parseRepo('me/data')).toBe('me/data')
  })
  it('rejects anything else', () => {
    expect(() => parseRepo('https://evil.test/x')).toThrow()
    expect(() => parseRepo('me/data/../x')).toThrow()
  })
})

describe('syncFile', () => {
  it('creates the file when it does not exist', async () => {
    const fetch = vi.fn(async (_u: string, init?: RequestInit) => init?.method === 'PUT' ? new Response('{}', { status: 201 }) : new Response('', { status: 404 }))
    vi.stubGlobal('fetch', fetch)
    await syncFile(account, 'favorites.json', { a: { id: 'a', updatedAt: 1 } })
    const body = JSON.parse(fetch.mock.calls[1][1]!.body as string)
    expect(body.sha).toBeUndefined()
    expect(unb64(body.content)).toHaveProperty('a')
  })

  it('re-reads and merges after a write conflict', async () => {
    let reads = 0
    const puts: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        puts.push(init.body as string)
        return new Response('{}', { status: puts.length === 1 ? 409 : 200 })
      }
      reads++
      const remote = reads === 1 ? {} : { r: { id: 'r', updatedAt: 2, note: 'ñandú' } }
      return Response.json({ sha: `s${reads}`, content: b64(remote) })
    }))
    const merged = await syncFile(account, 'bookmarks.json', { l: { id: 'l', updatedAt: 1 } })
    expect(Object.keys(merged).sort()).toEqual(['l', 'r'])
    expect(JSON.parse(puts[1]).sha).toBe('s2')
    expect((merged.r as { note?: string }).note).toBe('ñandú')
  })

  it('does not write when nothing changed', async () => {
    const data = { a: { id: 'a', updatedAt: 1 } }
    const fetch = vi.fn(async (_u: string, _i?: RequestInit) => Response.json({ sha: 's', content: b64(data) }))
    vi.stubGlobal('fetch', fetch)
    await syncFile(account, 'favorites.json', data)
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('reports authorization errors', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 401 })))
    await expect(syncFile(account, 'favorites.json', {})).rejects.toThrow('401')
  })
})
