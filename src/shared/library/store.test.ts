import { merge } from './merge'
import { alive, useLibrary } from './store'

const track = { id: 'ep', title: 'Episode', url: 'https://x.test/e.mp3', live: false }

beforeEach(() => useLibrary.setState({ favorites: {}, bookmarks: {}, sources: {} }))

describe('library', () => {
  it('toggles favorites, keeping a tombstone on removal', () => {
    useLibrary.getState().toggleFavorite(track)
    expect(alive(useLibrary.getState().favorites)).toHaveLength(1)
    useLibrary.getState().toggleFavorite(track)
    expect(alive(useLibrary.getState().favorites)).toHaveLength(0)
    expect(useLibrary.getState().favorites.ep.deleted).toBe(true)
  })
  it('adds, edits and removes bookmarks with notes', () => {
    const id = useLibrary.getState().addBookmark(track, 95, 'good part')
    useLibrary.getState().editBookmark(id, 'better')
    expect(alive(useLibrary.getState().bookmarks)[0]).toMatchObject({ time: 95, note: 'better' })
    useLibrary.getState().remove('bookmarks', id)
    expect(alive(useLibrary.getState().bookmarks)).toHaveLength(0)
  })
})

describe('merge', () => {
  it('keeps the newest version of every record from both sides', () => {
    const a = { x: { id: 'x', updatedAt: 1 }, y: { id: 'y', updatedAt: 5 } }
    const b = { x: { id: 'x', updatedAt: 2, deleted: true }, y: { id: 'y', updatedAt: 4 }, z: { id: 'z', updatedAt: 1 } }
    expect(merge(a, b)).toEqual({ x: b.x, y: a.y, z: b.z })
  })
})

describe('merge with untrusted data', () => {
  it('drops malformed records and unsafe addresses from synced or imported files', () => {
    const remote = {
      ok: { id: 'ok', updatedAt: 1, track: { url: 'https://x.test/a' } },
      broken: null,
      noStamp: { id: 'noStamp' },
      mismatch: { id: 'other', updatedAt: 1 },
      script: { id: 'script', updatedAt: 1, track: { url: 'javascript:alert(1)' } },
      source: { id: 'source', updatedAt: 1, url: 'file:///etc/passwd' },
    }
    expect(Object.keys(merge({}, remote as never))).toEqual(['ok'])
    expect(merge({}, 'nonsense' as never)).toEqual({})
  })
})
