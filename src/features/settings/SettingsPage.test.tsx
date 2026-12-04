import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSubscriptions } from '../../shared/catalog/subscriptions'
import { usePrefs } from '../../shared/i18n/prefs'
import { alive, useLibrary } from '../../shared/library/store'
import { useSecrets } from '../../shared/secrets'
import { SettingsPage } from './SettingsPage'

const renderPage = () => render(<QueryClientProvider client={new QueryClient()}><SettingsPage /></QueryClientProvider>)

beforeEach(() => {
  usePrefs.setState({ lang: 'en', model: 'base' })
  useSecrets.setState({ accounts: null, password: '' })
  useLibrary.setState({ favorites: {}, bookmarks: {}, sources: {} })
})

it('adds a custom source for an edition and category', async () => {
  renderPage()
  await userEvent.type(screen.getByLabelText('Name'), 'Mi radio')
  await userEvent.type(screen.getByLabelText('Stream or feed URL'), 'https://x.test/live.mp3')
  await userEvent.selectOptions(screen.getByLabelText('Source edition'), 'es-MX')
  await userEvent.selectOptions(screen.getByLabelText('Source category'), 'culture')
  await userEvent.click(screen.getByRole('button', { name: 'Add source' }))
  expect(alive(useLibrary.getState().sources)[0]).toMatchObject({ name: 'Mi radio', edition: 'es-MX', category: 'culture', kind: 'radio' })
})

it('chooses the transcription model', async () => {
  renderPage()
  await userEvent.selectOptions(screen.getByLabelText('Transcription model'), 'tiny')
  expect(usePrefs.getState().model).toBe('tiny')
})

it('stores accounts encrypted and keeps them locked after locking', async () => {
  renderPage()
  await userEvent.type(screen.getByLabelText('Master password'), 'correct horse')
  await userEvent.click(screen.getByRole('button', { name: 'Unlock or create vault' }))
  await userEvent.type(await screen.findByLabelText('repo'), 'me/data')
  await userEvent.type(screen.getByLabelText('token'), 'tkn-123')
  await userEvent.click(screen.getByRole('button', { name: 'Add account' }))
  await screen.findByRole('button', { name: 'Sync now' })
  expect(localStorage.getItem('rg-vault')).not.toContain('tkn-123')
  await userEvent.click(screen.getByRole('button', { name: 'Lock' }))
  expect(screen.queryByRole('button', { name: 'Sync now' })).not.toBeInTheDocument()
}, 20_000)

it('drops the lists of the repositories when the vault is deleted', async () => {
  localStorage.setItem('rg-vault', '{}')
  useSubscriptions.setState({ repos: { old: [] } })
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: 'Delete vault' }))
  expect(useSubscriptions.getState().repos).toEqual({})
})
