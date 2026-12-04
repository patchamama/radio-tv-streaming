import { act, render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { ItemCard } from './ItemCard'
import { SourceCard } from './SourceCard'

const source = { id: 'r', name: 'Radio', kind: 'radio' as const, edition: 'de' as const, category: 'news' as const, url: 'https://x.test/live', homepage: 'https://x.test/' }

beforeEach(() => {
  usePrefs.setState({ lang: 'en' })
  usePlayer.getState().stop()
})

it('highlights the card of the channel being played, with a text cue besides the color', () => {
  render(<ul><SourceCard source={source} /></ul>)
  const card = screen.getByRole('listitem')
  expect(card).not.toHaveClass('playing')
  act(() => usePlayer.getState().play({ id: 'r', title: 'Radio', url: source.url, live: true }))
  expect(card).toHaveClass('playing')
  expect(card).toHaveAttribute('aria-current', 'true')
  expect(card).toHaveTextContent('Playing')
  act(() => usePlayer.getState().stop())
  expect(card).not.toHaveClass('playing')
})

it('highlights the episode being played', () => {
  render(<ul><ItemCard item={{ id: 'e', sourceId: 's', title: 'Ep', link: '', summary: '', audioUrl: 'https://x.test/e.mp3' }} sourceName="S" /></ul>)
  act(() => usePlayer.getState().play({ id: 'e', title: 'Ep', url: 'https://x.test/e.mp3', live: false }))
  expect(screen.getByRole('listitem')).toHaveClass('playing')
})
