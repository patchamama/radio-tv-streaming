import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { useSecrets } from '../../shared/secrets'
import { UpdateAllSection } from './UpdateAllSection'

const asked: string[] = []
beforeEach(() => {
  asked.length = 0
  usePrefs.setState({ lang: 'en' })
  useSecrets.setState({ accounts: [{ id: '1', platform: 'github', label: 'mine', fields: { repo: 'me/data', token: 't' } }] })
  vi.stubGlobal('caches', { open: async () => ({ put: async () => {}, match: async () => undefined, delete: async () => true }) })
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const path = url.split('/contents/')[1]
    asked.push(`${init.method ?? 'GET'} ${path ?? 'repo'}`)
    if (path === undefined) return Response.json({ private: true })
    if ((init.method ?? 'GET') !== 'GET') return Response.json({})
    return new Response('', { status: 404 })
  })
})
afterEach(() => vi.unstubAllGlobals())

it('updates the vocabulary, the channels, favourites, bookmarks and sources with one button', async () => {
  render(<UpdateAllSection />)
  await userEvent.click(screen.getByRole('button', { name: 'Update vocabulary and channels' }))
  expect(await screen.findByText(/Done: \d+ words and \d+ imported channels/)).toBeInTheDocument()
  for (const file of ['vocabulary/', 'sources.imported.json', 'favorites.json', 'bookmarks.json', 'sources.custom.json']) {
    expect(asked.some((a) => a.includes(file))).toBe(true)
  }
})

it('asks to connect a repository when there is none, and to unlock the vault when it is locked', async () => {
  useSecrets.setState({ accounts: [] })
  render(<UpdateAllSection />)
  await userEvent.click(screen.getByRole('button', { name: 'Update vocabulary and channels' }))
  expect(screen.getByText(/First connect a GitHub repository/)).toBeInTheDocument()
  useSecrets.setState({ accounts: null })
  await userEvent.click(screen.getByRole('button', { name: 'Update vocabulary and channels' }))
  expect(await screen.findByText(/Unlock the vault/)).toBeInTheDocument()
})
