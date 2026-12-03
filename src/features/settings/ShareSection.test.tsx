import { render, screen } from '@testing-library/react'
import { usePrefs } from '../../shared/i18n/prefs'
import { shareUrl, ShareSection } from './ShareSection'

it('shares the public address when running locally', () => {
  expect(shareUrl(new URL('http://localhost:4173/#settings'))).toBe('https://patchamama.github.io/radio-tv-streaming/')
  expect(shareUrl(new URL('https://me.test/app/?code=1#settings'))).toBe('https://me.test/app/')
})

it('shows a QR code for the page', async () => {
  usePrefs.setState({ lang: 'en' })
  render(<ShareSection />)
  expect(await screen.findByRole('img', { name: /QR code/ })).toHaveAttribute('src', expect.stringContaining('data:image/svg+xml'))
})
