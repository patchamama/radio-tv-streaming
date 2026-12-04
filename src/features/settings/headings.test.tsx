import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { usePrefs } from '../../shared/i18n/prefs'
import { SettingsPage } from './SettingsPage'

it('keeps the settings headings readable even when menus show only icons', () => {
  usePrefs.setState({ lang: 'en', display: 'icons' })
  render(<QueryClientProvider client={new QueryClient()}><SettingsPage /></QueryClientProvider>)
  const heading = screen.getByRole('heading', { name: 'Import and export' })
  expect(heading.querySelector('.sr-only')).toBeNull()
})
