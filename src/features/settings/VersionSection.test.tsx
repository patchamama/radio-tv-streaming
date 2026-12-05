import { render, screen } from '@testing-library/react'
import { usePrefs } from '../../shared/i18n/prefs'
import { useUpdate } from '../../shared/update-store'
import { VersionSection } from './VersionSection'

const published = (version: string) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ version }))))

beforeEach(() => {
  usePrefs.setState({ lang: 'en' })
  useUpdate.setState({ next: null, state: 'idle' })
})
afterEach(() => vi.unstubAllGlobals())

it('checks the published version every time settings are opened', async () => {
  published(__APP_VERSION__)
  const first = render(<VersionSection />)
  expect(await screen.findByText('You have the latest version.')).toBeInTheDocument()
  expect(screen.getByText(`v${__APP_VERSION__}`, { exact: false })).toBeInTheDocument()
  first.unmount()
  published('999.0.0')
  render(<VersionSection />)
  expect(await screen.findByRole('button', { name: /Update!/ })).toHaveAccessibleName('Update! Update to v999.0.0')
})

it('says so when the version cannot be checked', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))))
  render(<VersionSection />)
  expect(await screen.findByText('The version could not be checked.')).toBeInTheDocument()
})

it('asks again with a refresh icon, which still says what it does', async () => {
  published(__APP_VERSION__)
  render(<VersionSection />)
  await screen.findByText('You have the latest version.')
  const button = screen.getByRole('button', { name: 'Check again' })
  expect(button).toHaveTextContent('')
  expect(button.querySelector('svg')).not.toBeNull()
  expect(button).toHaveAttribute('title', 'Check again')
})
