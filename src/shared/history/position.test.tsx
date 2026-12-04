import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HistoryPage } from '../../features/history/HistoryPage'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from '../player/PlayerBar'
import { usePlayer } from '../player/store'
import { YouTubeVideo } from '../youtube/YouTubeVideo'
import { recordPlayback, useHistory } from './store'

const track = { id: 'p', title: 'Podcast', url: 'https://x.test/p.mp3', live: false }
const video = { id: 'yt', title: 'Talk', url: 'https://www.youtube.com/watch?v=abcdefghijk', live: false, page: true }

beforeEach(() => {
  usePrefs.setState({ lang: 'en' })
  useHistory.setState({ entries: [] })
  usePlayer.setState({ track: null, autoplay: false, positions: {}, seekTo: null, time: 0 })
})

const says = (info: object) => {
  const frame = document.querySelector('iframe')!
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.youtube-nocookie.com', source: frame.contentWindow, data: JSON.stringify({ event: 'infoDelivery', info }) }))
  })
}
const saved = () => useHistory.getState().entries[0].position

it('keeps in the history where the player is, and keeps it when chosen again', () => {
  const stop = recordPlayback()
  usePlayer.getState().play(track)
  usePlayer.getState().savePosition(track, 125)
  expect(saved()).toBe(125)
  usePlayer.getState().stop()
  usePlayer.getState().play(track)
  expect(saved()).toBe(125)
  stop()
})

it('keeps where a YouTube video is every ten seconds, on pause and on closing, and forgets it at the end', () => {
  useHistory.getState().see({ track: video, videoId: 'abcdefghijk' })
  const view = render(<YouTubeVideo videoId="abcdefghijk" title="Talk" />)
  says({ currentTime: 0, duration: 600, playerState: 1 })
  says({ currentTime: 5 })
  expect(saved()).toBeUndefined()
  says({ currentTime: 12 })
  expect(saved()).toBe(12)
  says({ currentTime: 15 })
  expect(saved()).toBe(12)
  says({ playerState: 2 })
  expect(saved()).toBe(15)
  says({ playerState: 1, currentTime: 19 })
  view.unmount()
  expect(saved()).toBe(19)
  render(<YouTubeVideo videoId="abcdefghijk" title="Talk" />)
  says({ currentTime: 595, duration: 600, playerState: 1 })
  expect(saved()).toBe(0)
})

it('starts again from the saved position when chosen in the history', async () => {
  useHistory.setState({ entries: [{ at: Date.now(), track: video, videoId: 'abcdefghijk', position: 754 }, { at: Date.now() - 1, track, position: 90 }] })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  render(
    <>
      <HistoryPage />
      <PlayerBar />
    </>,
  )
  expect(screen.getByText('Stopped at 12:34')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Play Podcast' }))
  expect(usePlayer.getState()).toMatchObject({ seekTo: 90 })
  await userEvent.click(screen.getByRole('button', { name: 'Play Talk' }))
  expect(document.querySelector('iframe')!.src).toContain('&start=754')
  expect(document.querySelector('li iframe')).toBeNull()
})
