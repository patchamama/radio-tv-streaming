import { render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { README_SYNC, SyncGuide } from './SyncGuide'

it('tells what to do to keep and sync the data, says to use the own user and links to the guide in the README', () => {
  usePrefs.setState({ lang: 'en' })
  render(<SyncGuide />)
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(screen.getByText(/always use your own GitHub user/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Full guide in the README' })).toHaveAttribute('href', README_SYNC)
  expect(README_SYNC).toBe('https://github.com/patchamama/radio-tv-streaming#your-data-and-sync')
})
