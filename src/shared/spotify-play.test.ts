// @vitest-environment node
import { merge } from './library/merge'
import { spotifyEpisodes, startSpotify } from './spotify-play'

const events = () => ({ error: vi.fn() })
const listeners: Record<string, (data: never) => void> = {}
const player = { connect: vi.fn(async () => { listeners.ready({ device_id: 'dev1' } as never); return true }), disconnect: vi.fn(), addListener: (name: string, cb: (d: never) => void) => void (listeners[name] = cb) }

beforeEach(() => {
  vi.stubGlobal('sessionStorage', { getItem: () => JSON.stringify({ token: 'tk', expires: Date.now() + 60_000 }) })
  vi.stubGlobal('window', { Spotify: { Player: vi.fn(function () { return player }) } })
})

it('connects the browser as a Spotify device and plays the chosen episode there', async () => {
  const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  await startSpotify('acc', 'spotify:episode:abc', 12, events())
  await vi.waitFor(() => expect(fetch).toHaveBeenCalled())
  expect(fetch.mock.calls[0][0]).toBe('https://api.spotify.com/v1/me/player/play?device_id=dev1')
  expect(JSON.parse(fetch.mock.calls[0][1]!.body as string)).toEqual({ uris: ['spotify:episode:abc'], position_ms: 12000 })
})

it('reports a missing Premium subscription', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })))
  const e = events()
  await startSpotify('acc', 'spotify:episode:abc', 0, e)
  listeners.account_error({} as never)
  expect(e.error).toHaveBeenCalledWith('premium')
})

it('lists the episodes of a show', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ items: [null, { id: 'e1', name: 'One', duration_ms: 61000, release_date: '2026-01-02' }] })))
  expect(await spotifyEpisodes('show1', 'acc', 'DE')).toMatchObject([{ id: 'spotify:e1', title: 'One', track: { url: 'spotify:episode:e1', account: 'acc' } }])
})

it('keeps Spotify favorites when synchronizing', () => {
  const record = { id: 'f', updatedAt: 1, track: { id: 'f', title: 't', url: 'spotify:episode:abc', live: false } }
  expect(merge({}, { f: record })).toHaveProperty('f')
  expect(merge({}, { f: { ...record, track: { ...record.track, url: 'spotify:evil:<x>' } } })).toEqual({})
})
