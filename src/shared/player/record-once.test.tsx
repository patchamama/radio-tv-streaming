import { act, render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

beforeEach(() => usePrefs.setState({ lang: 'en', ticker: false }))

it('keeps one button of each kind among the options, however often the player changes', () => {
  const track = { id: 'dlf', title: 'Dlf', url: 'https://radio.test/live.mp3', live: true }
  usePlayer.setState({ track, autoplay: false })
  render(<PlayerBar tools={(t) => <p key={t.url}>tools</p>} />)
  for (const time of [1, 2, 3, 4]) act(() => usePlayer.setState({ time, rate: 1 + time / 10, sounding: time % 2 === 0 }))
  expect(screen.getAllByRole('button', { name: 'Save with transcript: Dlf', hidden: true })).toHaveLength(1)
  expect(screen.getAllByText('tools')).toHaveLength(1)
})
