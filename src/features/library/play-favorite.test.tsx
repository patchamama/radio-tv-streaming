import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useHistory } from '../../shared/history/store'
import { usePrefs } from '../../shared/i18n/prefs'
import { useLibrary } from '../../shared/library/store'
import { usePlayer } from '../../shared/player/store'
import type { Track } from '../../shared/types'
import { recordPlayback } from '../../shared/history/store'
import { PlayerBar } from '../../shared/player/PlayerBar'
import { LibraryPage } from './LibraryPage'

const arte: Track = { id: 'arte:102842-001-A', title: 'Der Wald', url: 'https://www.arte.tv/de/videos/102842-001-A/der-wald/', live: false, page: true }
const rtve: Track = { id: 'rtve:17012345', title: 'Paraísos', url: 'https://www.rtve.es/play/videos/x/17012345/', live: false, page: true }
const collection: Track = { id: 'arte:RC-012345', title: 'Reihe', url: 'https://www.arte.tv/de/videos/RC-012345/reihe/', live: false, page: true }
const channel: Track = { id: 'yt-arte', title: 'ARTEde', url: 'https://www.youtube.com/channel/UC1', live: false, page: true }
const shared: Track = { id: 'https://www.arte.tv/embeds/fr/090000-000-F?autoplay=true', title: 'Envoyé', url: 'https://www.arte.tv/fr/x', live: false, page: true }
const video: Track = { id: 'yt:abcdefghijk', title: 'Doku', subtitle: 'ARTEde', url: 'https://www.youtube.com/watch?v=abcdefghijk', live: false, page: true }
const book: Track = { id: 'book', title: 'Faust', url: 'https://archive.org/details/faust_librivox', live: false, page: true }
const ard: Track = { id: 'ard:1', title: 'Krimi', url: 'https://www.ardmediathek.de/video/1', live: false, page: true, detail: 'https://api.ardmediathek.de/page-gateway/pages/daserste/item/x' }
const episode: Track = { id: 'ep', title: 'Folge', url: 'https://x.test/e.mp3', live: false }
const foreign: Track = { id: 'https://evil.test/embed', title: 'Foreign', url: 'https://evil.test/page', live: false, page: true }

beforeEach(() => {
  usePrefs.setState({ lang: 'en' })
  usePlayer.getState().stop()
  useHistory.setState({ entries: [] })
  useLibrary.setState({ favorites: {}, bookmarks: {}, sources: {} })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.stubGlobal('fetch', vi.fn(async (input: string) => {
    if (input.includes('archive.org/metadata/faust_librivox')) return Response.json({ files: [{ name: 'faust 01.mp3', title: 'Teil 1', format: 'VBR MP3' }] })
    if (input.includes('/item/x')) return Response.json({ widgets: [{ mediaCollection: { embedded: { streams: [{ media: [{ url: 'https://ard.test/krimi.mp4', mimeType: 'video/mp4' }] }] } } }] })
    return Response.json([{ id: 'yt-arte', name: 'ARTEde', kind: 'youtube', edition: 'de', category: 'documentary', url: 'u', homepage: channel.url }])
  }))
  forget = recordPlayback()
})
afterEach(() => {
  forget()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
let forget = () => {}

const show = (...tracks: Track[]) => {
  for (const track of tracks) useLibrary.getState().toggleFavorite(track)
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LibraryPage />
      <PlayerBar />
    </QueryClientProvider>,
  )
}
const card = (title: string) => within(screen.getAllByText(title).map((e) => e.closest('li')).find(Boolean)!)
const player = () => screen.getByRole('region', { name: 'Player' })

it('plays an ARTE programme in the player, not inside its card', async () => {
  show(arte)
  await userEvent.click(card('Der Wald').getByRole('button', { name: 'Play Der Wald' }))
  expect(player().querySelector('iframe')).toHaveAttribute('src', 'https://www.arte.tv/embeds/de/102842-001-A?autoplay=true')
  expect(card('Der Wald').queryByTitle('Der Wald')?.tagName).not.toBe('IFRAME')
  expect(useHistory.getState().entries[0].embed).toContain('102842-001-A')
  expect(card('Der Wald').getByRole('link', { name: /Der Wald/ })).toHaveAttribute('href', arte.url)
  expect(within(player()).queryByRole('combobox', { name: /Speed/ })).not.toBeInTheDocument()
  await userEvent.click(within(player()).getByRole('button', { name: 'Close' }))
  expect(document.querySelector('iframe')).toBeNull()
})

it('plays a YouTube video in the player and notes it in the history', async () => {
  show(video)
  await userEvent.click(card('Doku').getByRole('button', { name: 'Play Doku' }))
  expect(player().querySelector('iframe')!.getAttribute('src')).toContain('youtube-nocookie.com/embed/abcdefghijk')
  expect(useHistory.getState().entries[0]).toMatchObject({ videoId: 'abcdefghijk' })
})

it('plays those of RTVE and the shared ones too', async () => {
  show(rtve, shared)
  await userEvent.click(card('Paraísos').getByRole('button', { name: 'Play Paraísos' }))
  expect(player().querySelector('iframe')).toHaveAttribute('src', 'https://secure-embed.rtve.es/drmn/embed/video/17012345')
  expect(card('Envoyé').getByRole('button', { name: 'Play Envoyé' })).toBeInTheDocument()
})

it('finds the sound of an audiobook and the video of an ARD programme when asked to play', async () => {
  show(book, ard)
  await userEvent.click(card('Faust').getByRole('button', { name: 'Play Faust' }))
  await waitFor(() => expect(usePlayer.getState().track).toMatchObject({ url: 'https://archive.org/download/faust_librivox/faust%2001.mp3', live: false }))
  await userEvent.click(card('Krimi').getByRole('button', { name: 'Play Krimi' }))
  await waitFor(() => expect(usePlayer.getState().track).toMatchObject({ url: 'https://ard.test/krimi.mp4', video: true }))
})

it('plays saved sound and video files in the player, never inside the card', async () => {
  usePrefs.setState({ playerInCard: true })
  show(episode)
  await userEvent.click(card('Folge').getByRole('button', { name: 'Play Folge' }))
  expect(document.querySelector('[data-player-slot]')).toBeNull()
  expect(player()).toBeInTheDocument()
  usePrefs.setState({ playerInCard: false })
})

it('does not bring a framed player back on a later visit', () => {
  usePlayer.getState().play({ ...video, videoId: 'abcdefghijk' })
  expect(localStorage.getItem('rg-player')).not.toContain('abcdefghijk')
})

it('offers no player where the publisher has none, nor for an unknown one', () => {
  show(collection, foreign)
  expect(screen.queryByRole('button', { name: /^Play / })).not.toBeInTheDocument()
})

it('opens a favourite channel inside the app', async () => {
  show(channel)
  expect(await card('ARTEde').findByRole('link', { name: 'All episodes: ARTEde' })).toHaveAttribute('href', '#channel/yt-arte')
})

it('plays a saved Spotify page with the player Spotify offers', async () => {
  show({ id: 'sp', title: 'Pod', url: 'https://open.spotify.com/episode/4rOoJ6Egrf8K2IrywzwOMk', live: false, page: true })
  await userEvent.click(card('Pod').getByRole('button', { name: 'Play Pod' }))
  expect(player().querySelector('iframe')).toHaveAttribute('src', 'https://open.spotify.com/embed/episode/4rOoJ6Egrf8K2IrywzwOMk')
})

it('offers no play or pause of its own on a minimized framed player', () => {
  usePrefs.setState({ playerPanel: 'min' })
  usePlayer.getState().play({ ...video, videoId: 'abcdefghijk' })
  show()
  expect(within(player()).queryByRole('button', { name: /^(Play|Pause)$/ })).not.toBeInTheDocument()
  usePrefs.setState({ playerPanel: 'normal' })
})
