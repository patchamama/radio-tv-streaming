import { decrypt, encrypt, toBase64, type Sealed } from '../vault/crypto'
import { useSecrets, type Account } from '../secrets'
import { mergeAccounts, shared, syncSecrets } from './secrets-sync'

const giphy: Account = { id: 'g', platform: 'giphy', label: 'giphy', fields: { key: 'giphy-secret-key-value' } }
const sources: Account = { id: 's', platform: 'github', label: 'patchamama/audios-privados', fields: { repo: 'patchamama/audios-privados', token: 'T'.repeat(30), use: 'sources' } }
const data: Account = { id: 'd', platform: 'github', label: 'me/data', fields: { repo: 'me/data', token: 'W'.repeat(30), use: 'sync' } }
const account = { repo: 'me/data', token: 'x' }

afterEach(() => vi.unstubAllGlobals())

it('shares the key of Giphy and the tokens of channel repositories, and never the token that writes the data', () => {
  expect(shared(giphy)).toBe(true)
  expect(shared(sources)).toBe(true)
  expect(shared(data)).toBe(false)
  expect(shared({ ...sources, fields: { ...sources.fields, token: '' } })).toBe(false)
})

it('adds what came from another device and keeps what is here', () => {
  const { all, added } = mergeAccounts([data, giphy], [giphy, sources, data])
  expect(added).toBe(1)
  expect(all.map((a) => a.id)).toEqual(['d', 'g', 's'])
})

describe('syncing the sealed file', () => {
  it('sends nothing without the master password in hand', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    useSecrets.setState({ accounts: null, password: '' })
    expect(await syncSecrets(account)).toBe(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('writes the shared accounts sealed, so the repository never holds them in plain text', async () => {
    useSecrets.setState({ accounts: [giphy, sources, data], password: 'master-password' })
    const sent: { body?: string }[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: { method?: string; body?: string }) => {
      if (init?.method === 'PUT') { sent.push(init); return new Response('{}') }
      return new Response('{}', { status: 404 })
    }))
    await syncSecrets(account)
    expect(sent).toHaveLength(1)
    const body = JSON.parse(sent[0].body!) as { content: string }
    const text = atob(body.content)
    expect(text).not.toContain('giphy-secret-key-value')
    expect(text).not.toContain('T'.repeat(30))
    expect(text).not.toContain('W'.repeat(30))
    const opened = await decrypt<Account[]>(JSON.parse(text) as Sealed, 'master-password')
    expect(opened.map((a) => a.id)).toEqual(['g', 's'])
  })

  it('brings the accounts another device sealed, and leaves a file sealed with another password alone', async () => {
    const sealed = toBase64(new TextEncoder().encode(JSON.stringify(await encrypt([sources], 'master-password'))))
    const reads = (content: string) => vi.fn(async (_url: string, init?: { method?: string; headers?: Record<string, string> }) => {
      if (init?.method === 'PUT') throw new Error('nothing to write')
      if (init?.headers?.accept?.includes('raw')) return new Response(atob(content))
      return new Response(JSON.stringify({ sha: 'abc' }))
    })
    useSecrets.setState({ accounts: [giphy], password: 'master-password' })
    vi.stubGlobal('fetch', reads(sealed))
    const saved = vi.spyOn(useSecrets.getState(), 'save').mockResolvedValue()
    // Sealed ones are read, and what is only in the repository is added (and then written back with both).
    await expect(syncSecrets(account)).rejects.toThrow()
    expect(saved).toHaveBeenCalledTimes(1)
    useSecrets.setState({ accounts: [giphy], password: 'another-password-here' })
    expect(await syncSecrets(account)).toBe(0)
    saved.mockRestore()
  })
})
