// @vitest-environment node
import { mergeCatalog } from '../../shared/catalog/merge-catalog'
import { useSubscriptions } from '../../shared/catalog/subscriptions'
import { usePrefs } from '../../shared/i18n/prefs'
import { alive, useLibrary } from '../../shared/library/store'
import type { Source } from '../../shared/types'
import { buildBackup, restoreBackup } from './backup'

const source: Source = { id: 'a', name: 'A', kind: 'radio', edition: 'de', category: 'news', url: 'https://a.test/s', homepage: 'https://a.test/' }

beforeEach(() => {
  vi.unstubAllGlobals()
  useLibrary.setState({ favorites: {}, bookmarks: {}, sources: {} })
  useSubscriptions.setState({ repos: {} })
  usePrefs.setState({ lang: 'es', palette: 'ocean', playerPosition: 'right' })
})

it('restores sources, favorites and settings from an exported file', () => {
  useLibrary.getState().addSource(source)
  useSubscriptions.getState().set('r1', [source])
  usePrefs.setState({ lang: 'de', playerPosition: 'left' })
  const file = JSON.stringify(buildBackup())
  useLibrary.setState({ sources: {} })
  useSubscriptions.setState({ repos: {} })
  usePrefs.setState({ lang: 'es', playerPosition: 'bottom' })
  restoreBackup(JSON.parse(file))
  expect(alive(useLibrary.getState().sources)).toHaveLength(1)
  expect(useSubscriptions.getState().repos.r1).toHaveLength(1)
  expect(usePrefs.getState()).toMatchObject({ lang: 'de', playerPosition: 'left' })
})

it('never exports credentials unless asked, and then only encrypted', () => {
  const sealed = '{"salt":"s","iv":"i","data":"d"}'
  vi.stubGlobal('localStorage', { getItem: () => sealed, setItem: vi.fn() })
  expect(buildBackup()).not.toHaveProperty('vault')
  expect(buildBackup({ credentials: true }).vault).toEqual(JSON.parse(sealed))
  vi.unstubAllGlobals()
})

it('ignores unknown or unsafe values', () => {
  restoreBackup({ settings: { lang: 'xx', playerPosition: 'middle', palette: 7 }, repositories: { r: [{ ...source, url: 'javascript:1' }] } })
  expect(usePrefs.getState()).toMatchObject({ lang: 'es', palette: 'ocean', playerPosition: 'right' })
  expect(useSubscriptions.getState().repos.r).toEqual([])
})

it('imports a plain list of sources and the old library format', () => {
  restoreBackup([source])
  expect(alive(useLibrary.getState().sources).map((s) => s.name)).toEqual(['A'])
  restoreBackup({ favorites: { f: { id: 'f', updatedAt: 1, track: { id: 'f', title: 't', url: 'https://x.test/', live: true } } } })
  expect(alive(useLibrary.getState().favorites)).toHaveLength(1)
  expect(() => restoreBackup('nonsense')).toThrow()
})

describe('importing what is already there', () => {
  const builtIn: Source = { ...source, id: 'dlf', url: 'https://dlf.test/stream' }
  const listed = () => mergeCatalog([builtIn], useLibrary.getState().sources, useSubscriptions.getState().repos)

  it('does not duplicate a source that matches a default or an own one, by id or address', () => {
    useLibrary.getState().addSource({ ...source, url: 'https://mine.test/s' })
    const summary = restoreBackup(
      [builtIn, { ...builtIn, id: 'other', url: 'HTTPS://DLF.test/stream/' }, { ...source, id: 'z', url: 'https://mine.test/s' }, { ...source, id: 'new', url: 'https://new.test/s' }, { ...source, id: 'new2', url: 'https://new.test/s' }],
      [builtIn],
    )
    expect(summary).toEqual({ added: 1, skipped: 4 })
    expect(listed()).toHaveLength(3)
  })

  it('keeps an edited copy of a default as a replacement, not a second entry', () => {
    restoreBackup({ sources: { dlf: { ...builtIn, name: 'My DLF', updatedAt: 5 } } }, [builtIn])
    expect(listed().map((s) => s.name)).toEqual(['My DLF'])
  })

  it('does not repeat favorites or bookmarks of the same audio', () => {
    const track = { id: 'a', title: 't', url: 'https://x.test/a.mp3', live: false }
    useLibrary.getState().toggleFavorite(track)
    useLibrary.getState().addBookmark(track, 10, 'n')
    restoreBackup({
      favorites: { b: { id: 'b', updatedAt: 1, track: { ...track, id: 'b' } } },
      bookmarks: { c: { id: 'c', updatedAt: 1, track, time: 10, note: 'n' }, d: { id: 'd', updatedAt: 1, track, time: 99, note: 'n' } },
    })
    expect(alive(useLibrary.getState().favorites)).toHaveLength(1)
    expect(alive(useLibrary.getState().bookmarks)).toHaveLength(2)
  })

  it('hides a default that an own source already covers', () => {
    expect(mergeCatalog([builtIn], { mine: { ...builtIn, id: 'mine', updatedAt: 1 } }).map((s) => s.id)).toEqual(['mine'])
  })
})
