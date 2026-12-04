import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { useSubscriptions } from '../../shared/catalog/subscriptions'
import { usePrefs } from '../../shared/i18n/prefs'
import { useSecrets, VAULT_STORAGE } from '../../shared/secrets'
import { toBase64 } from '../../shared/vault/crypto'
import { useScan } from './add-source'

const token = 'github_pat_ABCDEFGHIJ1234567890'
const list = {
  id: 'priv-de', name: 'German-Buch', kind: 'audiobook', edition: 'de', category: 'learning',
  url: 'https://www.youtube.com/playlist?list=PLx', homepage: 'https://www.youtube.com/playlist?list=PLx',
  library: { type: 'list', key: 'PLx' },
  items: [{ videoId: 'abcdefghijk', title: 'Erstes Buch', duration: 3600 }, { videoId: 'ABCDEFGHIJK', title: 'Zweites Buch' }],
}
const asked: { url: string; auth?: string }[] = []

beforeEach(() => {
  localStorage.removeItem(VAULT_STORAGE)
  useSecrets.setState({ accounts: null, password: '' })
  useSubscriptions.setState({ repos: {} })
  useScan.setState({ pending: null })
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  asked.length = 0
  vi.stubGlobal('fetch', vi.fn(async (input: string, init?: RequestInit) => {
    const url = String(input)
    asked.push({ url, auth: (init?.headers as Record<string, string> | undefined)?.authorization })
    if (url.includes('/contents/sources.json')) return new Response(JSON.stringify({ content: toBase64(new TextEncoder().encode(JSON.stringify([list]))) }))
    if (url.includes('api.github.com')) return new Response('{}', { status: 404 })
    return new Response('[]')
  }))
})
afterEach(() => vi.unstubAllGlobals())

it('adds the repository of a scanned address after asking, keeping the token out of the address', async () => {
  window.location.hash = `add-source?repo=me%2Faudio&name=audios&token=${token}`
  render(<App />)
  expect(await screen.findByText(/me\/audio/)).toBeInTheDocument()
  expect(window.location.hash).toBe('#settings')
  expect(asked.some((a) => a.url.includes('api.github.com'))).toBe(false)
  await userEvent.type(screen.getByLabelText('Master password', { selector: '#add-source-password' }), 'a long password')
  await userEvent.click(screen.getByRole('button', { name: 'Add these sources' }))
  await waitFor(() => expect(useSecrets.getState().accounts).toHaveLength(1))
  expect(Object.values(useSubscriptions.getState().repos).flat()).toHaveLength(1)
  expect(asked.find((a) => a.url.includes('api.github.com'))?.auth).toBe(`Bearer ${token}`)
  expect(useSecrets.getState().accounts?.[0]).toMatchObject({ platform: 'github', label: 'audios', fields: { repo: 'me/audio', use: 'sources', token } })
  expect(localStorage.getItem(VAULT_STORAGE)).not.toContain(token)
})

it('shows a private list in the audiobooks with the number of entries', async () => {
  useSubscriptions.setState({ repos: { a: [list as never] } })
  window.location.hash = 'audiobooks'
  render(<App />)
  expect(await screen.findByRole('heading', { name: /German-Buch \(2\)/ })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Media library: German-Buch' }))
  expect(await screen.findByRole('heading', { name: 'Media library: German-Buch (2)' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Watch Erstes Buch' })).toBeInTheDocument()
  expect(document.querySelector('img[src="https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg"]')).toBeInTheDocument()
})
