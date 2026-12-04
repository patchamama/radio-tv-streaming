import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { applyUpdate, isNewer } from '../update'
import { useUpdate } from '../update-store'
import { UpdateButton } from './UpdateButton'

vi.mock('../update', async (original) => ({ ...(await original<typeof import('../update')>()), applyUpdate: vi.fn(async () => {}) }))

const published = (version: string) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ version }))))

beforeEach(() => {
  usePrefs.setState({ lang: 'es' })
  useUpdate.setState({ next: null, state: 'idle' })
})
afterEach(() => vi.unstubAllGlobals())

it('compares versions number by number', () => {
  expect(isNewer('1.10.0', '1.9.9')).toBe(true)
  expect(isNewer('1.9.0', '1.9.0')).toBe(false)
  expect(isNewer('1.8.9', '1.9.0')).toBe(false)
  expect(isNewer('nonsense', '1.9.0')).toBe(false)
})

it('offers "Update!" when a newer version is published and applies it on click', async () => {
  published('999.0.0')
  render(<UpdateButton />)
  await userEvent.click(await screen.findByRole('button', { name: /Update!/ }))
  expect(applyUpdate).toHaveBeenCalled()
})

it.each([
  ['the same version', () => published(__APP_VERSION__)],
  ['no connection', () => vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))))],
])('offers nothing with %s', async (_case, arrange) => {
  arrange()
  render(<UpdateButton />)
  await waitFor(() => expect(fetch).toHaveBeenCalled())
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})
