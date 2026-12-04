import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useHistory } from '../../shared/history/store'
import { usePrefs } from '../../shared/i18n/prefs'
import { PlayerBar } from '../../shared/player/PlayerBar'
import { usePlayer } from '../../shared/player/store'
import { SharedPage } from '../shared/SharedPage'
import { HistoryPage } from './HistoryPage'

const embed = 'https://www.arte.tv/embeds/de/120441-000-A?autoplay=true'

beforeEach(() => {
  usePrefs.setState({ lang: 'en' })
  usePlayer.getState().stop()
  useHistory.setState({ entries: [] })
  vi.stubGlobal('fetch', vi.fn(async () => new Response('[]')))
})
afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

const show = (page: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      {page}
      <PlayerBar />
    </QueryClientProvider>,
  )
const inPlayer = () => {
  expect(document.querySelector('li iframe')).toBeNull()
  expect(screen.getByRole('region', { name: 'Player' }).querySelector('iframe')).toHaveAttribute('src', embed)
}

it('plays a programme of a media library again from the history, in the player', async () => {
  useHistory.setState({ entries: [{ at: Date.now(), track: { id: 'arte:1', title: 'Film', url: 'https://www.arte.tv/de/videos/1/', live: false, page: true }, embed }] })
  show(<HistoryPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Play Film' }))
  inPlayer()
})

it('plays a shared programme of a media library in the player', async () => {
  window.history.replaceState(null, '', `/?share=1&title=Film&embed=${encodeURIComponent(embed)}`)
  show(<SharedPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Play Film' }))
  inPlayer()
})
