import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../i18n/prefs'
import { offlineUrl } from '../offline/downloads'
import { usePlayer } from '../player/store'
import type { Track } from '../types'
import { RecordActions } from './RecordActions'
import { LIVE_LIMIT, useRecordings } from './store'
import { fakeCaches, mp3, streaming } from './test-support'

const closed = vi.fn()
let heard = 0
vi.mock('../speech/engine', () => ({
  modelKept: async () => true,
  createEngine: () => ({
    load: async () => 'webgpu',
    // A different sentence each time: the same one twice in a row is written once.
    recognizeTimed: async () => [{ start: 1, end: 2, text: heard++ ? `Guten Morgen ${heard}` : 'Guten Morgen' }],
    recognize: async () => '',
    close: closed,
  }),
}))
vi.mock('../speech/sources', async (original) => ({
  ...(await original<typeof import('../speech/sources')>()),
  fileChunks: async function* () {
    yield { audio: new Float32Array([0.5]), start: 0, end: 28 }
  },
}))

const radio: Track = { id: 'dlf', title: 'Deutschlandfunk', url: 'https://radio.test/live.mp3', live: true }
const episode: Track = { id: 'ep', title: 'Episode', url: 'https://pod.test/ep.mp3', live: false }
const all = () => Object.values(useRecordings.getState().items)
let sound = mp3(60)
let ends = false

beforeEach(() => {
  heard = 0
  sound = mp3(60)
  ends = false
  usePrefs.setState({ lang: 'en' })
  usePlayer.getState().stop()
  vi.stubGlobal('caches', fakeCaches())
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => (url.endsWith('sources.json') ? Response.json([]) : streaming(sound, ends, init?.signal))))
})
afterEach(async () => {
  for (const r of all()) await useRecordings.getState().remove(r.id)
  vi.unstubAllGlobals()
})

it('keeps a broadcast with its text, playable only after three minutes while it goes on', async () => {
  render(<ul><li className="card"><RecordActions track={radio} /></li></ul>)
  await userEvent.click(screen.getByRole('button', { name: 'Save with transcript: Deutschlandfunk' }))
  await vi.waitFor(() => expect(all()[0].seconds).toBeGreaterThan(50))
  expect(screen.getByRole('button', { name: /Stop saving: Deutschlandfunk/ })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Play saved transcript/ })).not.toBeInTheDocument()
  sound = mp3(10)
  act(() => void useRecordings.setState((s) => ({ items: { [all()[0].id]: { ...s.items[all()[0].id], seconds: 190 } } })))
  expect(screen.getByRole('button', { name: /Play saved transcript: Deutschlandfunk/ })).toBeInTheDocument()
  await vi.waitFor(() => expect(useRecordings.getState().lines[all()[0].id]?.[0]).toMatchObject({ start: 1, text: 'Guten Morgen' }))
})

it('ends at one hour', async () => {
  expect(LIVE_LIMIT).toBe(3600)
  sound = mp3(100)
  const id = useRecordings.getState().start(radio, 'de', 60)
  await vi.waitFor(() => expect(useRecordings.getState().items[id].capture).toBe('done'))
  expect(useRecordings.getState().items[id].seconds).toBeLessThan(90)
})

it('keeps an episode, offers to play it and always to save another one', async () => {
  sound = mp3(70)
  ends = true
  render(<ul><li className="card"><RecordActions track={episode} /></li></ul>)
  await userEvent.click(screen.getByRole('button', { name: 'Save with transcript: Episode' }))
  await vi.waitFor(() => expect(all()[0]).toMatchObject({ capture: 'done', text: 'done' }))
  const saved = all()[0]
  expect(useRecordings.getState().lines[saved.id].map((l) => l.start)).toEqual([1, expect.any(Number), expect.any(Number)])
  expect(document.querySelector('[data-recorded]')).not.toBeNull()
  expect(screen.getByRole('button', { name: 'Save with transcript: Episode' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /Play saved transcript: Episode/ }))
  const playing = usePlayer.getState().track!
  expect(playing).toMatchObject({ live: false, url: `https://recordings.invalid/${saved.id}` })
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn((b: Blob) => `blob:${b.type}:${b.size}`) }))
  expect(await offlineUrl(playing.url)).toBe(`blob:audio/mpeg:${sound.length}`)
})

it('says when a broadcast cannot be copied', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))
  render(<RecordActions track={episode} />)
  await userEvent.click(screen.getByRole('button', { name: 'Save with transcript: Episode' }))
  expect(await screen.findByRole('button', { name: /could not be saved/ })).toBeInTheDocument()
  expect(all()).toHaveLength(0)
})

it('offers nothing for what has no audio of its own', () => {
  const { container } = render(<RecordActions track={{ ...episode, page: true }} />)
  expect(container).toBeEmptyDOMElement()
})
