import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { useSubscriptions } from '../../shared/catalog/subscriptions'
import { usePrefs } from '../../shared/i18n/prefs'
import { useSecrets, VAULT_STORAGE } from '../../shared/secrets'
import { toBase64 } from '../../shared/vault/crypto'

const source = (id: string) => ({ id, name: id, kind: 'radio', edition: 'de', category: 'news', url: `https://x.test/${id}`, homepage: 'https://x.test/' })
let catalog = [source('old')]
let repo = [source('mine')]
let down = false
let repoDown = false
const asked: { url: string; cache?: string }[] = []

beforeEach(async () => {
  window.location.hash = 'settings'
  localStorage.removeItem(VAULT_STORAGE)
  useSecrets.setState({ accounts: null, password: '' })
  useSubscriptions.setState({ repos: {} })
  usePrefs.setState({ lang: 'en', edition: 'de', menuExpanded: true, ticker: false })
  catalog = [source('old')]
  repo = [source('mine')]
  down = repoDown = false
  asked.length = 0
  vi.stubGlobal('fetch', vi.fn(async (input: string, init?: RequestInit) => {
    const url = String(input)
    asked.push({ url, cache: init?.cache })
    if (url.includes('api.github.com')) {
      if (repoDown || !url.includes('/contents/sources.json')) return new Response('{}', { status: repoDown ? 500 : 404 })
      return new Response(JSON.stringify({ content: toBase64(new TextEncoder().encode(JSON.stringify(repo))) }))
    }
    if (down) throw new TypeError('offline')
    if (url.endsWith('data/sources.json')) return new Response(JSON.stringify(catalog))
    if (url.includes('data/feeds/')) return new Response(JSON.stringify({ generatedAt: '', items: [] }))
    return new Response('{}')
  }))
})
afterEach(() => vi.unstubAllGlobals())

const update = () => userEvent.click(screen.getByRole('button', { name: 'Update sources' }))
const withRepo = async () => {
  await useSecrets.getState().unlock('a long password')
  await useSecrets.getState().save([{ id: 'r', platform: 'github', label: 'audios', fields: { repo: 'me/audio', token: 't', use: 'sources' } }])
  useSubscriptions.setState({ repos: { r: [source('mine') as never] } })
}

it('downloads the catalog and the headlines again, past every copy', async () => {
  render(<App />)
  catalog = [source('old'), source('new')]
  await update()
  expect(await screen.findByText('Sources updated: 2')).toBeInTheDocument()
  expect(asked).toContainEqual(expect.objectContaining({ url: expect.stringContaining('data/sources.json'), cache: 'reload' }))
  expect(asked).toContainEqual(expect.objectContaining({ url: expect.stringContaining('data/feeds/de.json'), cache: 'reload' }))
  window.location.hash = 'radio'
  expect(await screen.findByRole('heading', { name: 'new' })).toBeInTheDocument()
})

it('reads the connected repositories again', async () => {
  await withRepo()
  render(<App />)
  repo = [source('mine'), source('another')]
  await update()
  expect(await screen.findByText('Sources updated: 3')).toBeInTheDocument()
  expect(useSubscriptions.getState().repos.r).toHaveLength(2)
})

it('asks for the master password when the repositories are locked', async () => {
  await withRepo()
  useSecrets.getState().lock()
  render(<App />)
  repo = [source('mine'), source('another')]
  await userEvent.type(screen.getByLabelText('Master password', { selector: '#refresh-password' }), 'a long password')
  await update()
  await waitFor(() => expect(useSubscriptions.getState().repos.r).toHaveLength(2))
})

it('names what could not be updated and keeps the sources it had', async () => {
  await withRepo()
  render(<App />)
  repoDown = true
  await update()
  expect(await screen.findByText(/audios:/)).toBeInTheDocument()
  expect(useSubscriptions.getState().repos.r).toHaveLength(1)
  down = true
  await update()
  expect(await screen.findByText(/could not be downloaded/)).toBeInTheDocument()
})

it('removes lists left behind by deleted accounts, which would hide the new ones', async () => {
  await withRepo()
  useSubscriptions.setState({ repos: { gone: [source('mine') as never], r: [source('mine') as never] } })
  render(<App />)
  repo = [source('mine'), source('another')]
  await update()
  await screen.findByText('Sources updated: 3')
  expect(Object.keys(useSubscriptions.getState().repos)).toEqual(['r'])
})

it('says that locked repositories were left as they were', async () => {
  await withRepo()
  useSecrets.getState().lock()
  render(<App />)
  await update()
  expect(await screen.findByText(/repositories were not updated/)).toBeInTheDocument()
})
