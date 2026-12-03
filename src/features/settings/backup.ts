import { useSubscriptions } from '../../shared/catalog/subscriptions'
import { DISPLAYS, usePrefs } from '../../shared/i18n/prefs'
import { LANGS } from '../../shared/i18n/messages'
import { merge, type Stamped } from '../../shared/library/merge'
import { useLibrary, type LibraryData } from '../../shared/library/store'
import { MODELS } from '../../shared/models'
import { POSITIONS } from '../../shared/player/layout'
import { VAULT_STORAGE } from '../../shared/secrets'
import { MODES, PALETTES } from '../../shared/theme'
import { EDITIONS } from '../../shared/types'
import { parseSources } from './source-repo'

const LIBRARY: (keyof LibraryData)[] = ['favorites', 'bookmarks', 'sources']

const ALLOWED = {
  lang: LANGS,
  model: Object.keys(MODELS),
  display: DISPLAYS,
  palette: Object.keys(PALETTES),
  mode: MODES,
  playerPosition: POSITIONS,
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
export function restoreBackup(data: unknown) {
  if (Array.isArray(data)) {
    const sources = Object.fromEntries(parseSources(data).map((s) => [s.id, { ...s, updatedAt: Date.now() }]))
    useLibrary.getState().absorb({ sources: merge(useLibrary.getState().sources, sources) })
    return
  }
  if (!data || typeof data !== 'object') throw new Error('Not a backup file')
  const file = data as Partial<LibraryData> & { settings?: Record<string, unknown>; repositories?: Record<string, unknown>; vault?: unknown }
  for (const name of LIBRARY) {
    if (file[name]) useLibrary.getState().absorb({ [name]: merge<Stamped>(useLibrary.getState()[name], file[name]) })
  }
  const settings = Object.entries(file.settings ?? {}).filter(([key, value]) => (ALLOWED[key as Setting] as readonly unknown[] | undefined)?.includes(value))
  usePrefs.setState(Object.fromEntries(settings))
  for (const [id, sources] of Object.entries(file.repositories ?? {})) useSubscriptions.getState().set(id, parseSources(sources))
  const vault = file.vault as Record<string, unknown> | undefined
  // An existing vault is never overwritten.
  if (vault && Object.values(vault).every((v) => typeof v === 'string' || typeof v === 'number') && !localStorage.getItem(VAULT_STORAGE)) {
    localStorage.setItem(VAULT_STORAGE, JSON.stringify(vault))
  }
}
