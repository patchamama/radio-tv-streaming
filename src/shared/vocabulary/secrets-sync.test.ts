import { decrypt, encrypt, toBase64, type Sealed } from '../vault/crypto'
import { useSecrets, type Account } from '../secrets'
import { usePrefs } from '../i18n/prefs'
import { useLlm } from '../llm/config'
import { mergeAccounts, SECTIONS, shared, syncSecrets, useSyncChoice } from './secrets-sync'

const giphy: Account = { id: 'g', platform: 'giphy', label: 'giphy', fields: { key: 'giphy-secret-key-value' } }
const sources: Account = { id: 's', platform: 'github', label: 'patchamama/audios-privados', fields: { repo: 'patchamama/audios-privados', token: 'T'.repeat(30), use: 'sources' } }
const data: Account = { id: 'd', platform: 'github', label: 'me/data', fields: { repo: 'me/data', token: 'W'.repeat(30), use: 'sync' } }
const account = { repo: 'me/data', token: 'x' }

beforeEach(() => useSyncChoice.setState({ enabled: [...SECTIONS], last: {} }))
afterEach(() => vi.unstubAllGlobals())

it('shares every key and the tokens of channel repositories, and never the token that writes the data', () => {
  expect(shared(giphy)).toBe(true)
  expect(shared({ id: 'o', platform: 'openai', label: 'o', fields: { key: 'k' } })).toBe(true)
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
    const opened = await decrypt<{ sections: Record<string, { data: unknown }> }>(JSON.parse(text) as Sealed, 'master-password')
    expect((opened.sections.keys.data as Account[]).map((a) => a.id)).toEqual(['g', 's'])
    expect(Object.keys(opened.sections).sort()).toEqual(['keys', 'llm', 'prefs', 'vocabulary'])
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

describe('the rest of the settings', () => {
  const seal = async (sections: object) => toBase64(new TextEncoder().encode(JSON.stringify(await encrypt({ v: 2, sections }, 'master-password'))))
  const serve = (content: string, put: (body: string) => void) => vi.fn(async (_url: string, init?: { method?: string; body?: string; headers?: Record<string, string> }) => {
    if (init?.method === 'PUT') { put(init.body!); return new Response('{}') }
    if (init?.headers?.accept?.includes('raw')) return new Response(atob(content))
    return new Response(JSON.stringify({ sha: 'abc' }))
  })

  it('brings the language model and the settings of another device, but not what belongs to a device', async () => {
    useSecrets.setState({ accounts: [], password: 'master-password' })
    vi.spyOn(useSecrets.getState(), 'save').mockResolvedValue()
    usePrefs.setState({ lang: 'en', wordSound: true, playerSizes: { w: 300 } })
    const remote = await seal({
      llm: { stamp: 5, data: { kind: 'openai', url: '', model: 'gpt-x', prompt: 'p' } },
      prefs: { stamp: 5, data: { lang: 'de', wordSound: false, playerSizes: { w: 999 }, madeUp: 1 } },
    })
    vi.stubGlobal('fetch', serve(remote, () => {}))
    await syncSecrets(account)
    expect(useLlm.getState()).toMatchObject({ kind: 'openai', model: 'gpt-x' })
    expect(usePrefs.getState().lang).toBe('de')
    expect(usePrefs.getState().wordSound).toBe(false)
    expect(usePrefs.getState().playerSizes).toEqual({ w: 300 })
    expect(usePrefs.getState()).not.toHaveProperty('madeUp')
  })

  it('syncs only the sections that are chosen, and what was changed here goes out instead of being replaced', async () => {
    useSecrets.setState({ accounts: [], password: 'master-password' })
    usePrefs.setState({ lang: 'en' })
    useLlm.setState({ kind: 'ollama', model: 'mine' })
    useSyncChoice.setState({ enabled: ['llm'], last: {} })
    const sent: string[] = []
    const remote = await seal({ llm: { stamp: 5, data: { kind: 'openai', url: '', model: 'theirs', prompt: 'p' } } })
    vi.stubGlobal('fetch', serve(remote, (b) => sent.push(b)))
    // First time on this device: what is there is adopted.
    await syncSecrets(account)
    expect(useLlm.getState().model).toBe('theirs')
    expect(sent).toHaveLength(0)
    expect(usePrefs.getState().lang).toBe('en')
    // Changed here after that: it goes out, and the other device's copy does not overwrite it.
    useLlm.setState({ model: 'changed-here' })
    await syncSecrets(account)
    expect(sent).toHaveLength(1)
    const opened = await decrypt<{ sections: Record<string, { data: { model: string } }> }>(JSON.parse(atob((JSON.parse(sent[0]) as { content: string }).content)) as Sealed, 'master-password')
    expect(opened.sections.llm.data.model).toBe('changed-here')
    expect(Object.keys(opened.sections)).toEqual(['llm'])
  })
})
