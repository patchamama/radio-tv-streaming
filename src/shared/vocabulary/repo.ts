import { useSubscriptions } from '../catalog/subscriptions'
import type { Source } from '../types'
import { GitHubError, githubHeaders, parseRepo, readFile, repoApi, syncFile, type GitHubAccount } from '../github'
import { alive } from '../library/store'
import { merge, type Collection } from '../library/merge'
import { toBase64 } from '../vault/crypto'
import { extensionOf, readClip, removeClip, writeClip } from './clips'
import { usePrefs } from '../i18n/prefs'
import { beepedClip } from './beeped'
import { deviceId } from './device'
import { syncSecrets } from './secrets-sync'
import { useVocabulary, type Entry } from './store'
import { isEntry } from './valid'

/** The file of before, when every device wrote the same one: it is still read, never written. */
const LEGACY = 'vocabulary.json'
/** One file per device, written by that device alone: devices never overwrite each other's. */
const WORDS = 'vocabulary'
const FOLDER = 'vocabulary-audio'
/** The same sounds with a beep at the start and at the end of the word, to listen to in the repository. */
export const BEEP_FOLDER = 'vocabulary-audio-beep'

/** The name of the sound of a word in the repository, apart from its extension. */
export async function clipName(e: Pick<Entry, 'id' | 'clip'>) {
  return e.clip ? `${await hashOf(e.id, 12)}-${await hashOf(e.clip.text, 4)}` : null
}

async function hashOf(text: string, bytes: number) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  return Array.from(hash.slice(0, bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function isPublic(account: GitHubAccount) {
  const res = await fetch(repoApi(account), { headers: githubHeaders(account), cache: 'no-store' })
  if (!res.ok) throw new GitHubError(res.status)
  return ((await res.json()) as { private?: boolean }).private === false
}

export type Connection = { state: 'ok' | 'read' | 'missing' | 'token' | 'offline'; repo: string; public: boolean }

/** Asks GitHub whether the repository exists, whether the token is accepted and whether it may write. */
export async function testRepo(account: GitHubAccount): Promise<Connection> {
  const repo = parseRepo(account.repo)
  try {
    const res = await fetch(repoApi(account), { headers: githubHeaders(account), cache: 'no-store' })
    if (res.status === 401) return { state: 'token', repo, public: false }
    if (!res.ok) return { state: 'missing', repo, public: false }
    const found = (await res.json()) as { private?: boolean; permissions?: { push?: boolean } }
    return { state: found.permissions?.push ? 'ok' : 'read', repo, public: found.private === false }
  } catch {
    return { state: 'offline', repo, public: false }
  }
}

interface Listed { name: string; path: string; sha: string }

async function list(account: GitHubAccount, folder: string): Promise<Listed[]> {
  const res = await fetch(`${repoApi(account)}/contents/${folder}`, { headers: githubHeaders(account), cache: 'no-store' })
  if (res.status === 404) return []
  if (!res.ok) throw new GitHubError(res.status)
  const found = (await res.json()) as unknown
  return Array.isArray(found) ? (found as Listed[]) : []
}

/** The words another device (or the old shared file) left in the repository; what is not whole is left out. */
async function othersWords(account: GitHubAccount, own: string): Promise<Collection<Entry>[]> {
  const paths = (await list(account, WORDS)).filter((f) => /^[\w-]+\.json$/.test(f.name) && `${WORDS}/${f.name}` !== own).map((f) => `${WORDS}/${f.name}`)
  const read = async (path: string, missing: boolean) => {
    try {
      const found = JSON.parse(new TextDecoder().decode(await readFile(account, path))) as Collection<Entry>
      return Object.fromEntries(Object.entries(found && typeof found === 'object' ? found : {}).filter(([, e]) => isEntry(e)))
    } catch (error) {
      // A file that is not JSON, or an old one that is not there, says nothing.
      if (error instanceof GitHubError && !(missing && error.status === 404)) throw error
      return {}
    }
  }
  return Promise.all([read(LEGACY, true), ...paths.map((p) => read(p, false))])
}

async function send(account: GitHubAccount, method: 'PUT' | 'DELETE', path: string, body: object) {
  const res = await fetch(`${repoApi(account)}/contents/${path}`, { method, headers: githubHeaders(account), body: JSON.stringify(body) })
  if (!res.ok) throw new GitHubError(res.status)
}

/** Brings the words of this device and of the repository together, with their sound. Answers how many words there are. */
export async function syncVocabulary(account: GitHubAccount): Promise<number> {
  const own = `${WORDS}/${deviceId()}.json`
  const before = useVocabulary.getState().words
  const brought = (await othersWords(account, own)).reduce((all, theirs) => merge(all, theirs), before)
  // This device's file holds what this device knows, others' words included; it is the only file it writes.
  const merged = await syncFile<Entry>(account, own, brought, isEntry)
  // A word heard elsewhere in another sentence leaves the sound kept here behind.
  for (const e of Object.values(merged)) if (before[e.id]?.clip && before[e.id].clip!.text !== e.clip?.text) await removeClip(e.id)
  // Merge again: a word may have been kept while the request was on its way.
  useVocabulary.setState({ words: merge(useVocabulary.getState().words, merged) })
  const listed = await list(account, FOLDER)
  for (const e of Object.values(merged)) {
    // Letters of any language would not make safe file names. The sentence is part of the name: another one, another sound.
    const word = await hashOf(e.id, 12)
    const file = e.clip && !e.deleted ? `${word}-${await hashOf(e.clip.text, 4)}.${extensionOf(e.clip.type)}` : null
    const found = listed.filter((f) => f.name.startsWith(`${word}-`))
    // A word still waiting for its sound leaves what the repository has.
    for (const old of found) if (e.deleted || (file && old.name !== file)) await send(account, 'DELETE', `${FOLDER}/${old.name}`, { message: 'chore: remove vocabulary sound', sha: old.sha })
    if (!file) continue
    const here = await readClip(e.id, e.clip!.type)
    const there = found.some((f) => f.name === file)
    if (here && !there) {
      const content = toBase64(new Uint8Array(await here.arrayBuffer()))
      await send(account, 'PUT', `${FOLDER}/${file}`, { message: 'chore: add vocabulary sound', content })
    } else if (!here && there) {
      await writeClip(e.id, await readFile(account, `${FOLDER}/${file}`))
    }
  }
  await syncBeeped(account, Object.values(merged))
  // The channels imported from other repositories travel along.
  await syncChannels(account)
  // The key of Giphy and the tokens of the channel repositories travel sealed, if the master password is at hand.
  await syncSecrets(account).catch(() => 0)
  return alive(useVocabulary.getState().words).length
}

/** The sounds with their beeps, made here from the sound kept and put in the repository for whoever listens there: a link in an export, the viewer. */
async function syncBeeped(account: GitHubAccount, entries: Entry[]) {
  const { beepSound, beepPause } = usePrefs.getState()
  if (beepSound === 'off' || typeof AudioContext === 'undefined') return
  const listed = await list(account, BEEP_FOLDER)
  for (const e of entries) {
    const name = await clipName(e)
    if (!name) continue
    const file = `${name}-${beepSound}.wav`
    const prefix = `${name.split('-')[0]}-`
    const found = listed.filter((f) => f.name.startsWith(prefix))
    for (const old of found) if (e.deleted || old.name !== file) await send(account, 'DELETE', `${BEEP_FOLDER}/${old.name}`, { message: 'chore: remove beeped vocabulary sound', sha: old.sha })
    if (e.deleted || found.some((f) => f.name === file)) continue
    const here = await readClip(e.id, e.clip!.type)
    const beeped = here && (await beepedClip(e, here, beepSound, beepPause))
    // A word whose sound cannot be marked is left without one there.
    if (beeped) await send(account, 'PUT', `${BEEP_FOLDER}/${file}`, { message: 'chore: add beeped vocabulary sound', content: toBase64(new Uint8Array(await beeped.arrayBuffer())) })
  }
}

/** Reads the vocabulary of a repository, with its sound, and writes nothing there: for a public one, or one that is only read. */
export async function importVocabulary(account: GitHubAccount): Promise<number> {
  const brought = (await othersWords(account, '')).reduce((all, theirs) => merge(all, theirs), {} as Collection<Entry>)
  useVocabulary.setState({ words: merge(useVocabulary.getState().words, brought) })
  for (const e of alive(brought)) {
    if (!e.clip || useVocabulary.getState().words[e.id]?.clip?.text !== e.clip.text || (await readClip(e.id, e.clip.type))) continue
    const file = `${FOLDER}/${await hashOf(e.id, 12)}-${await hashOf(e.clip.text, 4)}.${extensionOf(e.clip.type)}`
    // A sound that cannot be read leaves the word without it, as when it was kept without one.
    await writeClip(e.id, await readFile(account, file)).catch(() => {})
  }
  return alive(brought).length
}

/** Where the channels brought from the data repository are kept, apart from those read from the repositories of the vault. */
export const SYNCED = 'synced'
const CHANNELS = 'sources.imported.json'
type Channel = Source & { updatedAt: number; deleted?: boolean }

/** A channel read from another repository is a snapshot: all of them carry the same stamp, so nothing is rewritten without a change. */
const STAMP = 1

const isChannel = (record: unknown) => {
  const r = record as Record<string, unknown> | null
  return !!r && typeof r === 'object' && typeof r.id === 'string' && typeof r.name === 'string' && typeof r.url === 'string' && /^https?:\/\//i.test(r.url) && typeof r.updatedAt === 'number'
}

async function readChannels(account: GitHubAccount): Promise<Collection<Channel>> {
  try {
    const found = JSON.parse(new TextDecoder().decode(await readFile(account, CHANNELS))) as Collection<Channel>
    return Object.fromEntries(Object.entries(found && typeof found === 'object' ? found : {}).filter(([, c]) => isChannel(c)))
  } catch (error) {
    if (error instanceof GitHubError && error.status !== 404) throw error
    return {}
  }
}

/** Sends the channels imported from other repositories to the data repository, and brings those another device sent. Answers how many there are. */
export async function syncChannels(account: GitHubAccount): Promise<number> {
  const { repos, set } = useSubscriptions.getState()
  const local: Collection<Channel> = {}
  for (const [key, sources] of Object.entries(repos)) {
    if (key !== SYNCED) for (const s of sources) local[s.id] = { ...s, updatedAt: STAMP }
  }
  // With nothing to send, the file is only read: none is made for an empty list.
  const merged = Object.keys(local).length ? await syncFile<Channel>(account, CHANNELS, local, isChannel) : await readChannels(account)
  const own = new Set(Object.keys(local))
  // What came from elsewhere is kept apart; a channel this device already reads from its own repository is not repeated.
  const brought = Object.values(merged).filter((c) => !c.deleted && !own.has(c.id)).map(({ updatedAt: _stamp, deleted: _deleted, ...source }) => source as Source)
  set(SYNCED, brought)
  return Object.keys(local).length + brought.length
}
