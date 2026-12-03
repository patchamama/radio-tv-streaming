import { usePlayer } from './store'

const live = { id: 'dlf', title: 'DLF', url: 'u', live: true }
const episode = { id: 'ep', title: 'Episode', url: 'e', live: false }

describe('player store', () => {
  beforeEach(() => usePlayer.setState({ track: null, positions: {}, rate: 1 }))

  it('selects a track', () => {
    usePlayer.getState().play(live)
    expect(usePlayer.getState().track?.id).toBe('dlf')
  })
  it('remembers positions only for on-demand tracks', () => {
    usePlayer.getState().savePosition(live, 30)
    usePlayer.getState().savePosition(episode, 42)
    expect(usePlayer.getState().positions).toEqual({ ep: 42 })
  })
})
