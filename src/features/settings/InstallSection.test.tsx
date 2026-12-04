import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { InstallSection } from './InstallSection'

const device = (userAgent: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
const button = () => screen.getByRole('button', { name: 'Add to my phone' })

beforeEach(() => usePrefs.setState({ lang: 'en' }))

it('explains the Safari steps on an iPhone, which has no automatic install', async () => {
  device('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Safari')
  render(<InstallSection />)
  await userEvent.click(button())
  expect(screen.getByRole('list')).toHaveTextContent('Add to Home Screen')
  expect(screen.getByRole('list')).toHaveTextContent('Safari')
})

it('explains the browser menu on Android when no offer arrived', async () => {
  device('Mozilla/5.0 (Linux; Android 16) Chrome')
  render(<InstallSection />)
  await userEvent.click(button())
  expect(screen.getByRole('list')).toHaveTextContent('Install app')
})

it('opens the system install dialog when the browser offers it', async () => {
  device('Mozilla/5.0 (Linux; Android 16) Chrome')
  const prompt = vi.fn(async () => {})
  render(<InstallSection />)
  act(() => void window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt })))
  await userEvent.click(button())
  expect(prompt).toHaveBeenCalled()
})

it('offers to reopen the page in Safari from another iPhone browser', async () => {
  device('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605 CriOS/150 Mobile Safari/604')
  vi.stubGlobal('location', new URL('https://x.test/app/#settings'))
  const writeText = vi.fn(async () => {})
  const user = userEvent.setup()
  vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(writeText)
  render(<InstallSection />)
  expect(screen.getByRole('link', { name: 'Open in Safari' })).toHaveAttribute('href', 'x-safari-https://x.test/app/#settings')
  await user.click(screen.getByRole('button', { name: 'Copy address' }))
  expect(writeText).toHaveBeenCalledWith('https://x.test/app/#settings')
})

it('does not offer it inside Safari or on Android', () => {
  device('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605 Version/19.0 Mobile Safari/604')
  const { unmount } = render(<InstallSection />)
  expect(screen.queryByRole('link', { name: 'Open in Safari' })).not.toBeInTheDocument()
  unmount()
  device('Mozilla/5.0 (Linux; Android 16) Chrome Safari')
  render(<InstallSection />)
  expect(screen.queryByRole('link', { name: 'Open in Safari' })).not.toBeInTheDocument()
})
