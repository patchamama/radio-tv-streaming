import { usePlayer } from '../player/store'
import { recordPlayback, useHistory } from './store'

const track = (id: string) => ({ id, title: id, url: `https://x.test/${id}`, live: true })

beforeEach(() => {
  useHistory.setState({ entries: [] })
  usePlayer.setState({ track: null, autoplay: false })
})

it('notes what the player starts, newest first', () => {
  const stop = recordPlayback()
  usePlayer.getState().play(track('a'))
  usePlayer.getState().setTime(3)
  usePlayer.getState().play(track('b'))
  stop()
  usePlayer.getState().play(track('c'))
  expect(useHistory.getState().entries.map((e) => e.track.id)).toEqual(['b', 'a'])
})

it('does not note a track that is only restored, until it is played', () => {
  const stop = recordPlayback()
  usePlayer.setState({ track: track('a'), autoplay: false })
  expect(useHistory.getState().entries).toHaveLength(0)
  usePlayer.getState().play(track('a'))
  expect(useHistory.getState().entries).toHaveLength(1)
  stop()
})

it('keeps one line for something chosen again within half an hour, and a limited number', () => {
  vi.useFakeTimers({ now: new Date('2026-12-04T10:00:00') })
  const { see } = useHistory.getState()
  see({ track: track('a') })
  vi.advanceTimersByTime(10 * 60_000)
  see({ track: track('a') })
  expect(useHistory.getState().entries).toHaveLength(1)
  vi.advanceTimersByTime(40 * 60_000)
  see({ track: track('a') })
  expect(useHistory.getState().entries).toHaveLength(2)
  for (let n = 0; n < 600; n++) see({ track: track(`t${n}`) })
  expect(useHistory.getState().entries).toHaveLength(500)
  vi.useRealTimers()
})
