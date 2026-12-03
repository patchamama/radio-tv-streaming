import { render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { Labeled } from './Labeled'

const screenWidth = (phone: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: phone && query.includes('max-width'), addEventListener: vi.fn(), removeEventListener: vi.fn() }))

it.each([
  ['auto', true, true],
  ['auto', false, false],
  ['both', true, false],
  ['icons', false, true],
] as const)('with the %s preference (phone: %s) hides the text visually: %s', (display, phone, hidden) => {
  screenWidth(phone)
  usePrefs.setState({ display })
  render(<Labeled icon={<svg />} text="Radio" />)
  expect(screen.getByText('Radio').classList.contains('sr-only')).toBe(hidden)
})
