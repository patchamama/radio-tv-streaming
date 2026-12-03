import { bindMediaSession, updatePosition } from './media-session'

const handlers = new Map<string, ((d: Record<string, number>) => void) | null>()
const session = {
  metadata: null as unknown,
  setActionHandler: (a: string, h: ((d: Record<string, number>) => void) | null) => void handlers.set(a, h),
  setPositionState: vi.fn(),
}
const controls = () => ({ play: vi.fn(), pause: vi.fn(), stop: vi.fn(), seekBy: vi.fn(), seekTo: vi.fn() })

beforeEach(() => {
  handlers.clear()
  session.setPositionState.mockClear()
  vi.stubGlobal('navigator', { mediaSession: session })
  vi.stubGlobal('MediaMetadata', class { constructor(data: object) { Object.assign(this, data) } })
})

it('publishes the title and wires lock screen and headset buttons', () => {
  const c = controls()
  bindMediaSession({ id: 'a', title: 'Episode', subtitle: 'Show', url: 'u', live: false }, c)
  expect(session.metadata).toMatchObject({ title: 'Episode', artist: 'Show' })
  handlers.get('play')!({})
  handlers.get('seekforward')!({})
  handlers.get('previoustrack')!({})
  handlers.get('seekto')!({ seekTime: 12 })
  expect(c.play).toHaveBeenCalled()
  expect(c.seekBy.mock.calls).toEqual([[30], [-15]])
  expect(c.seekTo).toHaveBeenCalledWith(12)
})

it('offers no seeking for live streams and cleans up', () => {
  const unbind = bindMediaSession({ id: 'a', title: 'Radio', url: 'u', live: true }, controls())
  expect(handlers.get('seekforward')).toBeNull()
  unbind()
  expect(handlers.get('play')).toBeNull()
  expect(session.metadata).toBeNull()
})

it('reports the position only when it is meaningful', () => {
  updatePosition(10, Infinity, 1)
  expect(session.setPositionState).not.toHaveBeenCalled()
  updatePosition(200, 100, 1.5)
  expect(session.setPositionState).toHaveBeenCalledWith({ position: 100, duration: 100, playbackRate: 1.5 })
})
