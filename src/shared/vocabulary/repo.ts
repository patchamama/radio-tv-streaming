import { GitHubError, githubHeaders, readFile, repoApi, syncFile, type GitHubAccount } from '../github'
import { alive } from '../library/store'
import { merge } from '../library/merge'
import { toBase64 } from '../vault/crypto'
import { extensionOf, readClip, removeClip, writeClip } from './clips'
import { useVocabulary, type Entry } from './store'
import { isEntry } from './valid'

const FILE = 'vocabulary.json'
const FOLDER = 'vocabulary-audio'

async function hashOf(text: string, bytes: number) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  return Array.from(hash.slice(0, bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function isPublic(account: GitHubAccount) {
  const res = await fetch(repoApi(account), { headers: githubHeaders(account), cache: 'no-store' })
  if (!res.ok) throw new GitHubError(res.status)
  return ((await res.json()) as { private?: boolean }).private === false
}

interface Listed { name: string; path: string; sha: string }

async function listSounds(account: GitHubAccount): Promise<Listed[]> {
  const res = await fetch(`${repoApi(account)}/contents/${FOLDER}`, { headers: githubHeaders(account), cache: 'no-store' })
  if (res.status === 404) return []
  if (!res.ok) throw new GitHubError(res.status)
  return (await res.json()) as Listed[]
}

async function send(account: GitHubAccount, method: 'PUT' | 'DELETE', path: string, body: object) {
  const res = await fetch(`${repoApi(account)}/contents/${path}`, { method, headers: githubHeaders(account), body: JSON.stringify(body) })
  if (!res.ok) throw new GitHubError(res.status)
}

/** Brings the words of this device and of the repository together, with their sound. Answers how many words there are. */
export async function syncVocabulary(account: GitHubAccount): Promise<number> {
  const merged = await syncFile<Entry>(account, FILE, useVocabulary.getState().words, isEntry)
  // A word heard elsewhere in another sentence leaves the sound kept here behind.
  const before = useVocabulary.getState().words
  for (const e of Object.values(merged)) if (before[e.id]?.clip && before[e.id].clip!.text !== e.clip?.text) await removeClip(e.id)
  // Merge again: a word may have been kept while the request was on its way.
  useVocabulary.setState({ words: merge(useVocabulary.getState().words, merged) })
  const listed = await listSounds(account)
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
  return alive(useVocabulary.getState().words).length
}
