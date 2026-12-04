import { useSubscriptions } from '../../shared/catalog/subscriptions'
import { DISPLAYS, usePrefs, TICKER_SPEEDS } from '../../shared/i18n/prefs'
import { LANGS } from '../../shared/i18n/messages'
import { useLibrary, type LibraryData } from '../../shared/library/store'
import { MODELS } from '../../shared/models'
import { POSITIONS } from '../../shared/player/layout'
import { VAULT_STORAGE } from '../../shared/secrets'
import { MODES, PALETTES } from '../../shared/theme'
import { EDITIONS, type Source } from '../../shared/types'
import { mergeMarks, mergeSources, type Summary } from './import-merge'
import { parseSources } from './source-repo'

const LIBRARY: (keyof LibraryData)[] = ['favorites', 'bookmarks', 'sources']

const ALLOWED = {
  lang: LANGS,
  langChosen: [true, false],
  model: Object.keys(MODELS),
  display: DISPLAYS,
  palette: Object.keys(PALETTES),
  mode: MODES,
  playerPosition: POSITIONS,
  playerPanel: ['normal', 'max', 'min'],
  menuExpanded: [true, false],
  ticker: [true, false],
  tickerSpeed: TICKER_SPEEDS,
  edition: ['', ...EDITIONS],
} as const
type Setting = keyof typeof ALLOWED

export function buildBackup(options: { credentials?: boolean } = {}) {
  const library = useLibrary.getState()
  const prefs = usePrefs.getState()
  const sealed = options.credentials ? localStorage.getItem(VAULT_STORAGE) : null
  return {
    app: 'radio-tv-streaming',
    ...(Object.fromEntries(LIBRARY.map((n) => [n, library[n]])) as unknown as LibraryData),
    settings: Object.fromEntries((Object.keys(ALLOWED) as Setting[]).map((k) => [k, prefs[k]])),
    repositories: useSubscriptions.getState().repos,
    // The vault is exported exactly as stored: encrypted with the master password.
    ...(sealed ? { vault: JSON.parse(sealed) as Record<string, unknown> } : {}),
  }
}

/** Imports a full backup, an older library export or a plain list of sources. Files are untrusted input. */
export function restoreBackup(data: unknown, defaults: Source[] = []): Summary {
  if (!data || typeof data !== 'object') throw new Error('Not a backup file')
  const library = useLibrary.getState()
  const file = (Array.isArray(data) ? { sources: data } : data) as Partial<LibraryData> & { settings?: Record<string, unknown>; repositories?: Record<string, unknown>; vault?: unknown }
  const { result, added, skipped } = mergeSources(library.sources, file.sources, defaults)
  library.absorb({
    sources: result,
    ...(file.favorites ? { favorites: mergeMarks(library.favorites, file.favorites) } : {}),
    ...(file.bookmarks ? { bookmarks: mergeMarks(library.bookmarks, file.bookmarks) } : {}),
  })
  const settings = Object.entries(file.settings ?? {}).filter(([key, value]) => (ALLOWED[key as Setting] as readonly unknown[] | undefined)?.includes(value))
  usePrefs.setState(Object.fromEntries(settings))
  for (const [id, sources] of Object.entries(file.repositories ?? {})) useSubscriptions.getState().set(id, parseSources(sources))
  const vault = file.vault as Record<string, unknown> | undefined
  // An existing vault is never overwritten.
  if (vault && Object.values(vault).every((v) => typeof v === 'string' || typeof v === 'number') && !localStorage.getItem(VAULT_STORAGE)) {
    localStorage.setItem(VAULT_STORAGE, JSON.stringify(vault))
  }
  return { added, skipped }
}
