import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { ThemeToggle } from './ThemeToggle'

beforeEach(() => usePrefs.setState({ lang: 'en', mode: 'system' }))
afterEach(() => vi.unstubAllGlobals())

it('changes between light and dark by its icon, starting from what the device shows', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }))
  render(<ThemeToggle />)
  await userEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }))
  expect(usePrefs.getState().mode).toBe('light')
  await userEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
  expect(usePrefs.getState().mode).toBe('dark')
})
