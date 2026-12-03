import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

it('keeps speed, download, bookmarks and tools folded until asked for', async () => {
  usePrefs.setState({ lang: 'en' })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  usePlayer.getState().play({ id: 'ep', title: 'Episode', url: 'https://x.test/e.mp3', live: false })
  render(<PlayerBar tools={() => <p>extra tool</p>} />)
  const toggle = screen.getByRole('button', { name: 'Options' })
  const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(panel).toHaveClass('hidden')
  expect(panel).toHaveTextContent('Speed')
  expect(panel).toHaveTextContent('extra tool')
  expect(panel).toContainElement(screen.getByLabelText('Note'))
  await userEvent.click(toggle)
  expect(panel).not.toHaveClass('hidden')
})
