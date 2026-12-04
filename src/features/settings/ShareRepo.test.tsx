import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { ShareRepo } from './ShareRepo'

const account = { id: 'a', platform: 'github' as const, label: 'audios', fields: { repo: 'me/audio', token: 'github_pat_ABCDEFGHIJ1234567890', use: 'sources' } }

it('shows a QR code of the repository, with the token only when asked for', async () => {
  usePrefs.setState({ lang: 'en' })
  render(<ShareRepo account={account} />)
  await userEvent.click(screen.getByRole('button', { name: 'QR code' }))
  const image = () => screen.findByRole('img', { name: /QR code/ })
  expect((await image()).getAttribute('data-link')).not.toContain('github_pat')
  await userEvent.click(screen.getByRole('checkbox', { name: 'Include the token' }))
  expect((await image()).getAttribute('data-link')).toContain('github_pat')
  expect(screen.getByRole('alert')).toHaveTextContent('Anyone who sees')
})
