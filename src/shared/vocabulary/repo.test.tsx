import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { VocabularySection } from '../../features/settings/VocabularySection'
import { usePrefs } from '../i18n/prefs'
import { alive } from '../library/store'
import { useSecrets } from '../secrets'
import { fromBase64, toBase64 } from '../vault/crypto'
import { deviceId } from './device'
import { syncVocabulary } from './repo'
import { useVocabulary, type Entry } from './store'

const files = new Map<string, string>()
const clips = new Map<string, Response>()
const writes: string[] = []
let isPrivate = true
let canWrite = true

const text = (s: string) => toBase64(new TextEncoder().encode(s))
const mine = () => `vocabulary/${deviceId()}.json`
const read = (path: string) => new TextDecoder().decode(fromBase64(files.get(path)!))

beforeEach(() => {
  files.clear()
  clips.clear()
  writes.length = 0
  isPrivate = true
  canWrite = true
  usePrefs.setState({ lang: 'en' })
  useVocabulary.setState({ words: {}, pair: ['de', 'es'] })
  useSecrets.setState({ accounts: [{ id: '1', platform: 'github', label: 'mine', fields: { repo: 'me/audios', token: 't', use: 'sources' } }] })
  vi.stubGlobal('caches', { open: async () => ({ put: async (url: string, r: Response) => void clips.set(url, r), match: async (url: string) => clips.get(url)?.clone(), delete: async (url: string) => clips.delete(url) }) })
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const path = url.split('/contents/')[1]
    if (path === undefined) return Response.json({ private: isPrivate })
    const method = init.method ?? 'GET'
    if (method !== 'GET') {
      if (!canWrite) return new Response('', { status: 403 })
      writes.push(`${method} ${path}`)
      if (method === 'DELETE') files.delete(path)
      else files.set(path, (JSON.parse(String(init.body)) as { content: string }).content)
      return Response.json({})
    }
    if (path === 'vocabulary') {
      const found = [...files.keys()].filter((f) => f.startsWith('vocabulary/'))
      return found.length ? Response.json(found.map((f) => ({ name: f.split('/')[1], path: f, sha: 's' }))) : new Response('', { status: 404 })
    }
    if (path === 'vocabulary-audio') {
      const found = [...files.keys()].filter((f) => f.startsWith('vocabulary-audio/'))
      return found.length ? Response.json(found.map((f) => ({ name: f.split('/')[1], path: f, sha: 's' }))) : new Response('', { status: 404 })
    }
    if (!files.has(path)) return new Response('', { status: 404 })
    if (String((init.headers as Record<string, string>).accept).includes('raw')) return new Response(fromBase64(files.get(path)!))
    return Response.json({ sha: 's', content: files.get(path) })
  })
})
afterEach(() => vi.unstubAllGlobals())

const entry = (id: string, extra: Partial<Entry> = {}): Entry => ({ id, word: id, lang: 'de', into: 'es', translation: 'x', state: 'done', line: id, source: { title: 'Dlf' }, at: 1, updatedAt: 5, ...extra })
const account = { repo: 'me/audios', token: 't' }
const sound = { type: 'audio/mpeg', text: 'Haus' }
const keepSound = (id: string) => clips.set(`https://vocabulary.invalid/${encodeURIComponent(id)}`, new Response('mp3'))

it('writes the words and their sound to the repository', async () => {
  useVocabulary.setState({ words: { 'de:es:haus': entry('de:es:haus', { clip: sound }) } })
  keepSound('de:es:haus')
  await syncVocabulary(account)
  expect(Object.keys(JSON.parse(read(mine())))).toEqual(['de:es:haus'])
  const audio = [...files.keys()].find((f) => f.startsWith('vocabulary-audio/'))!
  expect(audio).toMatch(/^vocabulary-audio\/[0-9a-f]{24}-[0-9a-f]{8}\.mp3$/)
  expect(read(audio)).toBe('mp3')
  writes.length = 0
  await syncVocabulary(account)
  expect(writes).toEqual([])
})

it('brings words and sound to another device, leaving out what is not safe', async () => {
  useVocabulary.setState({ words: { a: entry('a', { clip: sound }) } })
  keepSound('a')
  await syncVocabulary(account)
  const kept = JSON.parse(read(mine()))
  files.delete(mine())
  kept.bad = { ...entry('bad'), source: { title: 'x', url: 'javascript:alert(1)' } }
  kept.odd = { id: 'odd', updatedAt: 9 }
  files.set('vocabulary/d-other.json', text(JSON.stringify(kept)))
  useVocabulary.setState({ words: {} })
  clips.clear()
  await syncVocabulary(account)
  expect(alive(useVocabulary.getState().words).map((e) => e.id)).toEqual(['a'])
  expect(await [...clips.values()][0].clone().text()).toBe('mp3')
})

it('replaces the sound when the word was heard in another sentence, here or elsewhere', async () => {
  useVocabulary.setState({ words: { a: entry('a', { clip: sound }) } })
  keepSound('a')
  await syncVocabulary(account)
  const [old] = [...files.keys()].filter((f) => f.endsWith('.mp3'))
  useVocabulary.getState().change('a', { clip: { ...sound, text: 'another' } })
  clips.set('https://vocabulary.invalid/a', new Response('new'))
  await syncVocabulary(account)
  const now = [...files.keys()].filter((f) => f.endsWith('.mp3'))
  expect(now).toHaveLength(1)
  expect(now[0]).not.toBe(old)
  expect(read(now[0])).toBe('new')
  // A device that still holds the former sound takes the new one.
  useVocabulary.setState({ words: { a: entry('a', { clip: sound }) } })
  clips.set('https://vocabulary.invalid/a', new Response('mp3'))
  await syncVocabulary(account)
  expect(await clips.get('https://vocabulary.invalid/a')!.clone().text()).toBe('new')
  expect([...files.keys()].filter((f) => f.endsWith('.mp3'))).toEqual(now)
})

it('removes the sound of a deleted word from the repository', async () => {
  useVocabulary.setState({ words: { a: entry('a', { clip: sound }) } })
  keepSound('a')
  await syncVocabulary(account)
  useVocabulary.getState().remove('a')
  await syncVocabulary(account)
  expect([...files.keys()]).toEqual([mine()])
  expect(JSON.parse(read(mine())).a.deleted).toBe(true)
})

it('saves from the settings to a repository already defined, also with nothing kept yet', async () => {
  files.set('vocabulary/d-other.json', text(JSON.stringify({ a: entry('a') })))
  render(<VocabularySection />)
  expect(screen.getByLabelText('Repository')).toHaveDisplayValue('mine')
  await userEvent.click(screen.getByRole('button', { name: 'Update vocabulary' }))
  expect(await screen.findByText('Vocabulary updated: 1 words')).toBeInTheDocument()
  expect(alive(useVocabulary.getState().words)).toHaveLength(1)
})

it('asks twice before writing to a public repository', async () => {
  isPrivate = false
  useVocabulary.setState({ words: { a: entry('a') } })
  render(<VocabularySection />)
  await userEvent.click(screen.getByRole('button', { name: 'Update vocabulary' }))
  expect(await screen.findByText(/anyone can read/i)).toBeInTheDocument()
  expect(writes).toEqual([])
  await userEvent.click(screen.getByRole('button', { name: 'Update anyway' }))
  expect(await screen.findByText('Vocabulary updated: 1 words')).toBeInTheDocument()
})

it('says so when the token may only read', async () => {
  canWrite = false
  useVocabulary.setState({ words: { a: entry('a') } })
  render(<VocabularySection />)
  await userEvent.click(screen.getByRole('button', { name: 'Update vocabulary' }))
  expect(await screen.findByText(/cannot write/i)).toBeInTheDocument()
})

it('keeps what each device writes in its own file and brings in what the others wrote', async () => {
  files.set('vocabulary/d-phone.json', text(JSON.stringify({ phone: entry('phone') })))
  files.set('vocabulary.json', text(JSON.stringify({ old: entry('old') })))
  useVocabulary.setState({ words: { here: entry('here') } })
  await syncVocabulary(account)
  expect(alive(useVocabulary.getState().words).map((e) => e.id).sort()).toEqual(['here', 'old', 'phone'])
  // Only the own file was written; the files of the others stay as they were.
  expect(writes).toEqual([`PUT ${mine()}`])
  expect(Object.keys(JSON.parse(read('vocabulary/d-phone.json')))).toEqual(['phone'])
  expect(Object.keys(JSON.parse(read('vocabulary.json')))).toEqual(['old'])
  expect(deviceId()).toBe(deviceId())
  expect(mine()).toMatch(/^vocabulary\/d-[0-9a-f]{10}\.json$/)
})

it('takes the newer record of a word that two devices keep, and a deletion travels too', async () => {
  files.set('vocabulary/d-phone.json', text(JSON.stringify({ a: entry('a', { translation: 'newer', updatedAt: 9 }), b: entry('b', { deleted: true, updatedAt: 9 }) })))
  useVocabulary.setState({ words: { a: entry('a', { translation: 'older', updatedAt: 5 }), b: entry('b', { updatedAt: 5 }) } })
  await syncVocabulary(account)
  expect(useVocabulary.getState().words.a.translation).toBe('newer')
  expect(alive(useVocabulary.getState().words).map((e) => e.id)).toEqual(['a'])
})

it('asks for the repository and its token when there is none, and keeps them in the vault', async () => {
  useSecrets.setState({ accounts: [], password: 'a long password' })
  files.set('vocabulary/d-phone.json', text(JSON.stringify({ phone: entry('phone') })))
  render(<VocabularySection />)
  await userEvent.type(screen.getByLabelText(/Repository \(user\/repository\)/), 'me/audios')
  await userEvent.type(screen.getByLabelText('GitHub token'), 'secret')
  await userEvent.click(screen.getByRole('button', { name: 'Connect and update' }))
  expect(await screen.findByLabelText('Repository')).toHaveDisplayValue('me/audios')
  expect(useSecrets.getState().accounts?.[0]).toMatchObject({ platform: 'github', fields: { repo: 'me/audios', token: 'secret' } })
})

it('names the data repository of a bare user from the settings', async () => {
  const { parseRepo } = await import('../github')
  expect(parseRepo('me')).toBe('me/radio-tv-streaming-data')
  usePrefs.setState({ dataRepo: 'my-data' })
  expect(parseRepo('me')).toBe('me/my-data')
  usePrefs.setState({ dataRepo: 'radio-tv-streaming-data' })
})
