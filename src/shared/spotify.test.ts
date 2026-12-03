// @vitest-environment node
import { authorizeUrl, exchangeCode } from './spotify'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  vi.stubGlobal('sessionStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  })
})

it('builds a PKCE authorization URL without any client secret', async () => {
  const url = new URL(await authorizeUrl('cid', 'acc', 'https://x.test/'))
  expect(url.origin).toBe('https://accounts.spotify.com')
  expect(url.searchParams.get('code_challenge_method')).toBe('S256')
  expect(url.searchParams.get('client_secret')).toBeNull()
})

it('exchanges the code only when the state matches', async () => {
  const fetch = vi.fn(async (_u: string, _i?: RequestInit) => Response.json({ access_token: 'tok', expires_in: 3600 }))
  vi.stubGlobal('fetch', fetch)
  const state = new URL(await authorizeUrl('cid', 'acc', 'https://x.test/')).searchParams.get('state')!
  expect(await exchangeCode('code', 'forged')).toBeNull()
  expect(fetch).not.toHaveBeenCalled()
  expect(await exchangeCode('code', state)).toBe('acc')
  expect([...store.values()].join()).toContain('tok')
})
