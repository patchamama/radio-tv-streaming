import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { useLibrary } from '../../shared/library/store'
import { usePlayer } from '../../shared/player/store'
import { LibraryPage } from './LibraryPage'

const track = { id: 'ep', title: 'Episode', url: 'https://x.test/e.mp3', live: false }

it('replays a bookmark at its position', async () => {
  usePrefs.setState({ lang: 'en' })
  useLibrary.setState({ favorites: {}, bookmarks: {}, sources: {} })
  useLibrary.getState().addBookmark(track, 95, 'good part')
  render(<LibraryPage />)
  await userEvent.click(screen.getByRole('button', { name: /1:35/ }))
  expect(usePlayer.getState()).toMatchObject({ track: { id: 'ep' }, seekTo: 95 })
  expect(screen.getByDisplayValue('good part')).toBeInTheDocument()
})
