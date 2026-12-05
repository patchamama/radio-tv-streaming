import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

beforeEach(() => {
  usePrefs.setState({ lang: 'en' })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  usePlayer.getState().play({ id: 'ep', title: 'Episode', url: 'https://x.test/e.mp3', live: false })
})

it('keeps speed, bookmarks and tools folded until asked for', async () => {
  render(<PlayerBar tools={() => <p>extra tool</p>} />)
  const toggle = screen.getByRole('button', { name: 'Options' })
  const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(panel).toHaveClass('hidden')
  expect(panel).toHaveTextContent('extra tool')
  expect(panel).toContainElement(screen.getByLabelText('Note'))
  expect(panel).toContainElement(screen.getByLabelText(/Speed/))
  // The buttons of what is playing never fold away.
  for (const name of ['Download: Episode', 'Share: Episode']) {
    const button = screen.getByRole('button', { name })
    expect(panel).not.toContainElement(button)
    expect(button.closest('.hidden')).toBeNull()
  }
  await userEvent.click(toggle)
  expect(panel).not.toHaveClass('hidden')
})

it('renders every control exactly once', () => {
  render(<PlayerBar />)
  expect(screen.getAllByLabelText(/Speed/)).toHaveLength(1)
  expect(screen.getAllByRole('button', { name: 'Download: Episode' })).toHaveLength(1)
  expect(screen.getAllByRole('button', { name: 'Favorite: Episode' })).toHaveLength(1)
})

it('uses an audio element for sound, which keeps playing on a locked phone', () => {
  const { container } = render(<PlayerBar />)
  expect(container.querySelector('audio')).toBeInTheDocument()
  expect(container.querySelector('video')).not.toBeInTheDocument()
})
