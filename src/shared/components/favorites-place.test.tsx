import { render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { ItemCard } from './ItemCard'
import { SourceCard } from './SourceCard'

beforeEach(() => usePrefs.setState({ lang: 'en' }))

it('puts one favorite button in the top right corner of a source card', () => {
  render(<SourceCard source={{ id: 'p', name: 'Pod', kind: 'podcast', edition: 'de', category: 'news', url: 'https://x.test/f', homepage: 'https://x.test/' }} />)
  expect(screen.getByRole('button', { name: 'Favorite: Pod' })).toHaveClass('fav-corner')
})

it('lets a written article be a favorite too', () => {
  render(<ItemCard item={{ id: 'n', sourceId: 's', title: 'News', link: 'https://x.test/n', summary: '' }} sourceName="S" />)
  expect(screen.getAllByRole('button', { name: 'Favorite: News' })).toHaveLength(1)
  expect(screen.getByRole('button', { name: 'Favorite: News' })).toHaveClass('fav-corner')
})
