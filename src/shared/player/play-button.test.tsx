import { act, render, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { playerToggle } from './element'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

beforeEach(() => {
  usePrefs.setState({ lang: 'en', playerPanel: 'normal' })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  usePlayer.getState().play({ id: 'dlf', title: 'Dlf', url: 'https://radio.test/live.mp3', live: true })
})
afterEach(() => vi.restoreAllMocks())

const options = () => within(document.getElementById('player-options')!)

it('has a button to play and stop right before saving and sharing', async () => {
  render(<PlayerBar />)
  const button = options().getByRole('button', { name: 'Play' })
  const share = options().getByRole('button', { name: /Share/ })
  expect(button.compareDocumentPosition(share) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(button).toBe(document.getElementById('player-options')!.querySelector('button'))
  const toggle = (playerToggle.current = vi.fn())
  await userEvent.click(button, { pointerEventsCheck: 0 })
  expect(toggle).toHaveBeenCalled()
  act(() => usePlayer.setState({ sounding: true }))
  expect(options().getByRole('button', { name: 'Pause' })).toBeInTheDocument()
})
