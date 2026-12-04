import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useHistory } from '../../shared/history/store'
import { usePrefs } from '../../shared/i18n/prefs'
import { useLibrary } from '../../shared/library/store'
import { usePlayer } from '../../shared/player/store'
import type { Track } from '../../shared/types'
import { LibraryPage } from './LibraryPage'

const arte: Track = { id: 'arte:102842-001-A', title: 'Der Wald', url: 'https://www.arte.tv/de/videos/102842-001-A/der-wald/', live: false, page: true }
const rtve: Track = { id: 'rtve:17012345', title: 'Paraísos', url: 'https://www.rtve.es/play/videos/x/17012345/', live: false, page: true }
const collection: Track = { id: 'arte:RC-012345', title: 'Reihe', url: 'https://www.arte.tv/de/videos/RC-012345/reihe/', live: false, page: true }
const channel: Track = { id: 'yt-arte', title: 'ARTEde', url: 'https://www.youtube.com/channel/UC1', live: false, page: true }
const shared: Track = { id: 'https://www.arte.tv/embeds/fr/090000-000-F?autoplay=true', title: 'Envoyé', url: 'https://www.arte.tv/fr/x', live: false, page: true }
const foreign: Track = { id: 'https://evil.test/embed', title: 'Foreign', url: 'https://evil.test/page', live: false, page: true }

beforeEach(() => {
  usePrefs.setState({ lang: 'en' })
  usePlayer.getState().stop()
  useHistory.setState({ entries: [] })
  useLibrary.setState({ favorites: {}, bookmarks: {}, sources: {} })
  vi.stubGlobal('fetch', vi.fn(async () => Response.json([{ id: 'yt-arte', name: 'ARTEde', kind: 'youtube', edition: 'de', category: 'documentary', url: 'u', homepage: channel.url }])))
})
afterEach(() => vi.unstubAllGlobals())

const show = (...tracks: Track[]) => {
  for (const track of tracks) useLibrary.getState().toggleFavorite(track)
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LibraryPage />
    </QueryClientProvider>,
  )
}
const card = (title: string) => within(screen.getByText(title).closest('li')!)

it('plays an ARTE programme inside its favourite card', async () => {
  show(arte)
  await userEvent.click(card('Der Wald').getByRole('button', { name: 'Play Der Wald' }))
  expect(document.querySelector('iframe')).toHaveAttribute('src', 'https://www.arte.tv/embeds/de/102842-001-A?autoplay=true')
  expect(useHistory.getState().entries[0].embed).toContain('102842-001-A')
  expect(card('Der Wald').getByRole('link', { name: /Der Wald/ })).toHaveAttribute('href', arte.url)
})

it('plays those of RTVE and the shared ones too', async () => {
  show(rtve, shared)
  await userEvent.click(card('Paraísos').getByRole('button', { name: 'Play Paraísos' }))
  expect(document.querySelector('iframe')).toHaveAttribute('src', 'https://secure-embed.rtve.es/drmn/embed/video/17012345')
  expect(card('Envoyé').getByRole('button', { name: 'Play Envoyé' })).toBeInTheDocument()
})

it('offers no player where the publisher has none, nor for an unknown one', () => {
  show(collection, foreign)
  expect(screen.queryByRole('button', { name: /^Play / })).not.toBeInTheDocument()
})

it('opens a favourite channel inside the app', async () => {
  show(channel)
  expect(await card('ARTEde').findByRole('link', { name: 'All episodes: ARTEde' })).toHaveAttribute('href', '#channel/yt-arte')
})
