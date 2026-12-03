import { archiveSearch } from '../../shared/archive'
import { cacheSearch } from '../../shared/cache/db'
import type { Account } from '../../shared/secrets'
import { spotifyToken } from '../../shared/spotify'
import { fetchJson } from '../../shared/catalog/useCatalog'
import { REGIONS } from '../../shared/editions'
import { safeUrl } from '../../shared/feeds/parse'
import { formatTime } from '../../shared/format'
import type { Edition, Track } from '../../shared/types'

export interface Result {
  id: string
  title: string
  subtitle?: string
  summary?: string
  link?: string
  date?: string
  plays?: number
  duration?: string
  episodes?: number
  subscribers?: number
  track?: Track
  feedUrl?: string
  archiveId?: string
  videoId?: string
  embedUrl?: string
}

type Search = (query: string, edition: Edition, account?: Account) => Promise<Result[]>

const iso = (value: string | number | undefined) => {
  const d = new Date(value ?? NaN)
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
}

interface Show {
  channel: string; topic: string; title: string; description?: string; timestamp: number
  duration?: number; url_video: string; url_website?: string
}

const mediathek: Search = async (query) => {
  const data = await fetchJson<{ result: { results: Show[] } }>('https://mediathekviewweb.de/api/query', {
    method: 'POST',
    // text/plain keeps the request "simple", so no CORS preflight is needed.
    headers: { 'content-type': 'text/plain' },
    body: JSON.stringify({
      queries: [{ fields: ['title', 'topic'], query }],
      sortBy: 'timestamp', sortOrder: 'desc', future: false, offset: 0, size: 30,
    }),
  })
  return data.result.results.map((s) => ({
    id: `mvw:${s.url_video}`,
    title: s.title,
    subtitle: `${s.channel} — ${s.topic}`,
    summary: s.description,
    link: safeUrl(s.url_website ?? ''),
    date: iso(s.timestamp * 1000),
    duration: s.duration ? formatTime(s.duration) : undefined,
    track: { id: `mvw:${s.url_video}`, title: s.title, subtitle: s.channel, url: s.url_video.replace(/^http:/, 'https:'), live: false, video: true, link: safeUrl(s.url_website ?? '') },
  }))
}

interface Podcast {
  collectionId: number; collectionName: string; artistName: string; feedUrl?: string
  releaseDate?: string; trackCount?: number; collectionViewUrl?: string; primaryGenreName?: string
}

const podcasts: Search = async (query, edition) => {
  const params = new URLSearchParams({ media: 'podcast', term: query, country: REGIONS[edition].country === 'CU' ? 'US' : REGIONS[edition].country, limit: '30' })
  const data = await fetchJson<{ results: Podcast[] }>(`https://itunes.apple.com/search?${params}`)
  return data.results.map((p) => ({
    id: `itunes:${p.collectionId}`,
    title: p.collectionName,
    subtitle: [p.artistName, p.primaryGenreName].filter(Boolean).join(' — '),
    link: safeUrl(p.collectionViewUrl ?? ''),
    date: iso(p.releaseDate),
    episodes: p.trackCount,
    feedUrl: safeUrl(p.feedUrl ?? '') || undefined,
  }))
}

interface Station {
  stationuuid: string; name: string; url_resolved: string; country: string; clickcount: number; homepage: string; tags?: string
}

const radio: Search = async (query, edition) => {
  const params = new URLSearchParams({ name: query, countrycode: REGIONS[edition].country, limit: '30', order: 'clickcount', reverse: 'true', hidebroken: 'true' })
  const data = await fetchJson<Station[]>(`https://de1.api.radio-browser.info/json/stations/search?${params}`)
  return data.map((s) => ({
    id: `rb:${s.stationuuid}`,
    title: s.name.trim(),
    subtitle: [s.country, s.tags?.split(',').slice(0, 4).join(', ')].filter(Boolean).join(' — '),
    link: safeUrl(s.homepage),
    plays: s.clickcount,
    track: { id: `rb:${s.stationuuid}`, title: s.name.trim(), url: s.url_resolved, live: true },
  }))
}

const archive: Search = async (query, edition) => {
  const terms = query.replace(/[^\p{L}\p{N} ]/gu, ' ').trim()
  const docs = await archiveSearch(`(${terms}) AND mediatype:(audio OR movies) AND language:(${REGIONS[edition].archive.join(' OR ')})`)
  return docs.map((d) => ({
    id: `ia:${d.identifier}`,
    title: d.title,
    subtitle: [d.creator].flat().filter(Boolean).join(', '),
    link: `https://archive.org/details/${encodeURIComponent(d.identifier)}`,
    date: iso(d.date),
    plays: d.downloads,
    archiveId: d.identifier,
  }))
}

interface YtSearch { items: { id: { videoId: string } }[] }
interface YtVideos { items: { id: string; snippet: { title: string; channelTitle: string; publishedAt: string; description: string }; statistics: { viewCount?: string } }[] }

const youtube: Search = async (query, edition, account) => {
  const key = account?.fields.key
  if (!key) return []
  const api = 'https://www.googleapis.com/youtube/v3'
  const { country } = REGIONS[edition]
  const found = await fetchJson<YtSearch>(`${api}/search?${new URLSearchParams({ part: 'id', type: 'video', maxResults: '25', q: query, regionCode: country, relevanceLanguage: edition.slice(0, 2), key })}`)
  if (!found.items.length) return []
  const videos = await fetchJson<YtVideos>(`${api}/videos?${new URLSearchParams({ part: 'snippet,statistics', id: found.items.map((i) => i.id.videoId).join(','), key })}`)
  return videos.items.map((v) => ({
    id: `yt:${v.id}`,
    title: v.snippet.title,
    subtitle: v.snippet.channelTitle,
    summary: v.snippet.description.slice(0, 300),
    link: `https://www.youtube.com/watch?v=${v.id}`,
    date: iso(v.snippet.publishedAt),
    plays: Number(v.statistics.viewCount ?? 0),
    videoId: v.id,
  }))
}

interface Fyyd { id: number; title: string; xmlURL: string; htmlURL?: string; episode_count?: number; lastpub?: string; author?: string }

const fyyd: Search = async (query) => {
  const data = await fetchJson<{ data: Fyyd[] }>(`https://api.fyyd.de/0.2/search/podcast?${new URLSearchParams({ title: query, count: '30' })}`)
  return data.data.map((p) => ({
    id: `fyyd:${p.id}`,
    title: p.title,
    subtitle: p.author,
    link: safeUrl(p.htmlURL ?? ''),
    date: iso(p.lastpub),
    episodes: p.episode_count,
    feedUrl: safeUrl(p.xmlURL) || undefined,
  }))
}

interface Gpodder { url: string; title: string; author?: string; website?: string; subscribers?: number }

const gpodder: Search = async (query) => {
  const data = await fetchJson<Gpodder[]>(`https://gpodder.net/search.json?${new URLSearchParams({ q: query })}`)
  return data.slice(0, 30).map((p) => ({
    id: `gpodder:${p.url}`,
    title: p.title,
    subtitle: p.author,
    link: safeUrl(p.website ?? ''),
    subscribers: p.subscribers,
    feedUrl: safeUrl(p.url) || undefined,
  }))
}

interface IndexFeed { id: number; title: string; url: string; link?: string; author?: string; episodeCount?: number; newestItemPubdate?: number }

const podcastindex: Search = async (query, _edition, account) => {
  const { key, secret } = account?.fields ?? {}
  if (!key || !secret) return []
  const time = String(Math.floor(Date.now() / 1000))
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(key + secret + time))
  const authorization = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  const data = await fetchJson<{ feeds: IndexFeed[] }>(`https://api.podcastindex.org/api/1.0/search/byterm?${new URLSearchParams({ q: query, max: '30' })}`, {
    headers: { 'x-auth-key': key, 'x-auth-date': time, authorization },
  })
  return data.feeds.map((p) => ({
    id: `pi:${p.id}`,
    title: p.title,
    subtitle: p.author,
    link: safeUrl(p.link ?? ''),
    date: p.newestItemPubdate ? iso(p.newestItemPubdate * 1000) : undefined,
    episodes: p.episodeCount,
    feedUrl: safeUrl(p.url) || undefined,
  }))
}

interface SpotifyEntry { id: string; name: string; description?: string; publisher?: string; release_date?: string; duration_ms?: number; total_episodes?: number; external_urls: { spotify: string } }

const spotify: Search = async (query, edition, account) => {
  const token = account && spotifyToken(account.id)
  if (!token) throw new Error('Spotify sign-in required')
  const { country } = REGIONS[edition]
  const data = await fetchJson<Record<'shows' | 'episodes', { items: (SpotifyEntry | null)[] }>>(
    `https://api.spotify.com/v1/search?${new URLSearchParams({ q: query, type: 'show,episode', limit: '10', market: country === 'CU' ? 'US' : country })}`,
    { headers: { authorization: `Bearer ${token}` } },
  )
  return (['show', 'episode'] as const).flatMap((kind) =>
    data[`${kind}s`].items.filter((e) => e !== null).map((e) => ({
      id: `spotify:${e.id}`,
      title: e.name,
      subtitle: e.publisher,
      summary: e.description?.slice(0, 300),
      link: safeUrl(e.external_urls.spotify),
      date: iso(e.release_date),
      duration: e.duration_ms ? formatTime(e.duration_ms / 1000) : undefined,
      episodes: e.total_episodes,
      embedUrl: `https://open.spotify.com/embed/${kind}/${encodeURIComponent(e.id)}`,
    })),
  )
}

const cache: Search = (query) => cacheSearch<Result & { date?: string }>(query)

export const providers = { cache, mediathek, podcasts, fyyd, gpodder, radio, archive, youtube, podcastindex, spotify }
export type ProviderId = keyof typeof providers
