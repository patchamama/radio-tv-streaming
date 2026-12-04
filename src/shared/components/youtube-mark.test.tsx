import { render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { ItemCard } from './ItemCard'

const item = { id: 'v', sourceId: 's', title: 'Lesson', link: 'https://www.youtube.com/watch?v=abcdefghijk', summary: '' }

it('marks the videos that come from YouTube', () => {
  usePrefs.setState({ lang: 'en' })
  const { rerender } = render(<ul><ItemCard item={item} sourceName="S" /></ul>)
  expect(screen.queryByRole('img', { name: 'YouTube' })).not.toBeInTheDocument()
  rerender(<ul><ItemCard item={{ ...item, videoId: 'abcdefghijk' }} sourceName="S" /></ul>)
  expect(screen.getByRole('img', { name: 'YouTube' })).toBeInTheDocument()
})
