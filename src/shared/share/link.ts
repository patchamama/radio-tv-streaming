import { isSpotifyUri } from '../spotify-play'
import { CATEGORIES, EDITIONS, type Category, type Edition, type SourceKind, type Track } from '../types'

/** The published app: a shared link must open for whoever receives it. */
export const APP_URL = 'https://patchamama.github.io/radio-tv-streaming/'

export interface Shared {
  title: string
  /** Name of the station, channel or show. */
  from?: string
  /** Audio or video the player can play. */
  url?: string
  live?: boolean
  video?: boolean
  /** YouTube video. */
  yt?: string
  /** Player page of a television library. */
  embed?: string
  /** Web page about it. */
  page?: string
  channel?: string
  id?: string
  /** The source it comes from, for whoever does not have it. */
  source?: string
  kind?: SourceKind
  feed?: string
  edition?: Edition
  category?: Category
  logo?: string
}

const TEXT = ['title', 'from', 'channel', 'id', 'source'] as const
const SECURE = ['url', 'logo', 'feed'] as const
const KINDS: readonly string[] = ['radio', 'tv', 'news', 'podcast', 'youtube', 'audiobook']
const EMBEDS = ['https://www.arte.tv/embeds/', 'https://secure-embed.rtve.es/drmn/embed/']

export function shareUrl(item: Shared): string {
  const query = new URLSearchParams({ share: '1' })
  for (const [key, value] of Object.entries(item)) if (value) query.set(key, value === true ? '1' : String(value))
  return `${APP_URL}?${query}`
}

const protocolOf = (value: string) => {
  try {
    return new URL(value).protocol
  } catch {
    return ''
  }
}

/** Reads a shared address. Anyone can write one, so only what is safe to show or play is kept. */
export function parseShared(search: string): Shared | null {
  const query = new URLSearchParams(search)
  if (query.get('share') !== '1') return null
  const item: Partial<Shared> = {}
  for (const key of TEXT) {
    const value = query.get(key)?.slice(0, 200)
    if (value) item[key] = value
  }
  for (const key of SECURE) {
    const value = query.get(key) ?? ''
    if (protocolOf(value) === 'https:') item[key] = value
  }
  const page = query.get('page') ?? ''
  if (['https:', 'http:'].includes(protocolOf(page))) item.page = page
  const yt = query.get('yt') ?? ''
  if (/^[\w-]{11}$/.test(yt)) item.yt = yt
  const embed = query.get('embed') ?? ''
  if (EMBEDS.some((start) => embed.startsWith(start))) item.embed = embed
  const [kind, edition, category] = ['kind', 'edition', 'category'].map((key) => query.get(key) ?? '')
  if (KINDS.includes(kind)) item.kind = kind as SourceKind
  if ((EDITIONS as readonly string[]).includes(edition)) item.edition = edition as Edition
  if ((CATEGORIES as readonly string[]).includes(category)) item.category = category as Category
  if (query.get('live') === '1') item.live = true
  if (query.get('video') === '1') item.video = true
  return item.title && (item.url || item.yt || item.embed || item.page) ? (item as Shared) : null
}

/** What can be handed to somebody else of something the player knows. */
export function sharedTrack(track: Track): Shared {
  const base = { title: track.title, from: track.subtitle, logo: track.logo }
  // Spotify needs the account of whoever listens: only its public page can travel.
  if (isSpotifyUri(track.url)) {
    const [, kind, id] = track.url.split(':')
    return { ...base, page: `https://open.spotify.com/${kind}/${id}` }
  }
  if (track.videoId) return { ...base, yt: track.videoId }
  if (track.page) return { ...base, page: track.url, ...(track.embed && EMBEDS.some((start) => track.embed!.startsWith(start)) && { embed: track.embed }) }
  return { ...base, url: track.url, live: track.live || undefined, video: track.video || undefined, page: track.link, channel: track.channel, id: track.live ? track.id : undefined }
}
