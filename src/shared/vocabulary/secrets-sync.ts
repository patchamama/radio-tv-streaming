import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { GitHubError, githubHeaders, readFile, repoApi, type GitHubAccount } from '../github'
import { usePrefs } from '../i18n/prefs'
import { useLlm, type LlmKind } from '../llm/config'
import { decrypt, encrypt, toBase64, type Sealed } from '../vault/crypto'
import { useSecrets, type Account } from '../secrets'
import { useVocabulary } from './store'

/** What travels, sealed with the master password. */
const FILE = 'secrets.sealed.json'

export const SECTIONS = ['keys', 'llm', 'prefs', 'vocabulary'] as const
export type Section = (typeof SECTIONS)[number]

interface Stamped { stamp: number; data: unknown }
interface Envelope { v: 2; sections: Partial<Record<Section, Stamped>> }

interface SyncState {
  /** The sections that travel; all of them unless one is taken away. */
  enabled: Section[]
  /** What each section was when it was last sent or received, to tell a change made here from one made elsewhere. */
  last: Partial<Record<Section, { hash: string; stamp: number }>>
}

export const useSyncChoice = create<SyncState>()(persist(() => ({ enabled: [...SECTIONS], last: {} }), { name: 'rg-sync-choice' }))

/** An account is shared when it is what other devices need: the keys and tokens, but never the token that writes the data repository. */
export const shared = (a: Account) => a.platform !== 'github' || (a.fields.use === 'sources' && !!a.fields.token)

/** What this device knows and the other devices sent, put together. What is here wins; what is only there is added. */
export function mergeAccounts(mine: Account[], theirs: Account[]): { all: Account[]; added: number } {
  const known = new Set(mine.map((a) => a.id))
  const kept = theirs.filter((a) => shared(a) && !known.has(a.id) && !mine.some((m) => m.platform === a.platform && m.label === a.label && JSON.stringify(m.fields) === JSON.stringify(a.fields)))
  return { all: [...mine, ...kept], added: kept.length }
}

/** Preferences that belong to a device, not to a person: the size of its player, the voices it has, the model of transcription it can run, the data repository it is reached through. */
const DEVICE = new Set(['playerSizes', 'ttsVoices', 'model', 'dataRepo', 'gpu', 'keepScreen'])

const stable = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x))

async function hashOf(value: unknown) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(stable(value))))
  return Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('')
}

const collect: Record<Section, () => unknown> = {
  keys: () => (useSecrets.getState().accounts ?? []).filter(shared).sort((a, b) => a.id.localeCompare(b.id)),
  llm: () => {
    const { kind, url, model, prompt } = useLlm.getState()
    return { kind, url, model, prompt }
  },
  prefs: () => Object.fromEntries(Object.entries(usePrefs.getState()).filter(([k, v]) => typeof v !== 'function' && !DEVICE.has(k))),
  vocabulary: () => {
    const { pair, study, categories } = useVocabulary.getState()
    return { pair, study, categories }
  },
}

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Puts what another device sent in its place, taking only what has the shape of what is here. Answers how many keys were added. */
async function apply(section: Section, data: unknown): Promise<number> {
  if (section === 'keys') {
    const { accounts } = useSecrets.getState()
    const { all, added } = mergeAccounts(accounts ?? [], Array.isArray(data) ? (data as Account[]) : [])
    if (added) await useSecrets.getState().save(all)
    return added
  }
  if (!object(data)) return 0
  if (section === 'llm') {
    const kinds: LlmKind[] = ['off', 'openai', 'claude', 'ollama', 'compatible']
    const { kind, url, model, prompt } = data
    useLlm.setState({
      ...(kinds.includes(kind as LlmKind) && { kind: kind as LlmKind }),
      ...(typeof url === 'string' && { url }),
      ...(typeof model === 'string' && { model }),
      ...(typeof prompt === 'string' && { prompt }),
    })
  } else if (section === 'prefs') {
    const here = usePrefs.getState() as unknown as Record<string, unknown>
    // Only what exists here, with the same kind of value; nothing that belongs to a device.
    usePrefs.setState(Object.fromEntries(Object.entries(data).filter(([k, v]) => k in here && !DEVICE.has(k) && typeof here[k] !== 'function' && typeof v === typeof here[k] && (v === null) === (here[k] === null))) as never)
  } else {
    const { pair, study, categories } = data
    useVocabulary.setState({
      ...(Array.isArray(pair) && pair.length === 2 && pair.every((p) => typeof p === 'string') && { pair: pair as [string, string] }),
      ...((study === 'review' || study === 'learn') && { study }),
      ...(Array.isArray(categories) && categories.every((c) => typeof c === 'string') && { categories: categories as string[] }),
    })
  }
  return 0
}

/** The file as it is read: the first version held only a list of accounts. */
function envelopeOf(value: unknown): Envelope {
  if (Array.isArray(value)) return { v: 2, sections: { keys: { stamp: 0, data: value } } }
  const sections = object(value) && object(value.sections) ? value.sections : {}
  const out: Envelope['sections'] = {}
  for (const name of SECTIONS) {
    const s = sections[name]
    if (object(s) && typeof s.stamp === 'number') out[name] = { stamp: s.stamp, data: s.data }
  }
  return { v: 2, sections: out }
}

/**
 * Keeps the settings of every device the same through the data repository, sealed with the master password.
 * Each section goes in only if it is chosen; the newest wins, and what was changed here since the last time goes out instead of being replaced.
 * Without the master password in hand nothing is sent or read. Answers how many keys came from elsewhere.
 */
export async function syncSecrets(account: GitHubAccount): Promise<number> {
  const { accounts, password } = useSecrets.getState()
  if (!accounts || !password) return 0
  const url = `${repoApi(account)}/contents/${FILE}`
  const res = await fetch(url, { headers: githubHeaders(account), cache: 'no-store' })
  if (!res.ok && res.status !== 404) throw new GitHubError(res.status)
  const current = res.ok ? ((await res.json()) as { sha: string }) : null
  let theirs: Envelope = { v: 2, sections: {} }
  if (current) {
    try {
      theirs = envelopeOf(await decrypt<unknown>(JSON.parse(new TextDecoder().decode(await readFile(account, FILE))) as Sealed, password))
    } catch {
      // Sealed with another password, or not whole: it is left as it is and nothing is written over it.
      return 0
    }
  }
  const out: Envelope = { v: 2, sections: { ...theirs.sections } }
  const memory = { ...useSyncChoice.getState().last }
  let added = 0
  let write = false
  for (const section of useSyncChoice.getState().enabled) {
    const remote = theirs.sections[section]
    const last = memory[section]
    let local = collect[section]()
    let hash = await hashOf(local)
    const unchanged = !!last && hash === last.hash
    let stamp = last?.stamp ?? 0
    let push: boolean
    if (remote && (!last || (unchanged && remote.stamp > last.stamp))) {
      added += await apply(section, remote.data)
      local = collect[section]()
      hash = await hashOf(local)
      stamp = remote.stamp
      // Keys of this device that the others do not have yet go out too.
      push = section === 'keys' && hash !== (await hashOf(remote.data))
    } else push = !remote || !unchanged
    if (push) {
      stamp = Date.now()
      out.sections[section] = { stamp, data: local }
      write = true
    }
    memory[section] = { hash, stamp }
  }
  if (write) {
    const content = toBase64(new TextEncoder().encode(JSON.stringify(await encrypt(out, password))))
    const put = await fetch(url, { method: 'PUT', headers: githubHeaders(account), body: JSON.stringify({ message: 'chore: update sealed settings', content, ...(current && { sha: current.sha }) }) })
    if (!put.ok) throw new GitHubError(put.status)
  }
  useSyncChoice.setState({ last: memory })
  return added
}
