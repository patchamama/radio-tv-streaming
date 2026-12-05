export const EDITIONS = ['de', 'en-GB', 'en-US', 'es-ES', 'es-MX', 'es-CU', 'pt-PT', 'pt-BR'] as const
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export const CATEGORIES = ['news', 'culture', 'documentary', 'youth', 'learning', 'music'] as const

export type Edition = (typeof EDITIONS)[number]
export type Level = (typeof LEVELS)[number]
export type Category = (typeof CATEGORIES)[number]
export type SourceKind = 'radio' | 'tv' | 'news' | 'podcast' | 'youtube' | 'audiobook'

/** Where a station publishes what it is broadcasting. */
export interface NowPlaying {
  type: 'ard' | 'orf' | 'wdr'
  key: string
}

/** Where a channel publishes what can be watched on demand. */
export interface Library {
  type: 'ard' | 'arte' | 'rtve' | 'mvw' | 'feed' | 'list'
  key: string
}

/** One entry of the index of a video. */
export interface Chapter {
  /** Seconds from the start. */
  time: number
  title: string
}

/** One video of a list that a repository publishes. */
export interface ListItem {
  videoId: string
  title: string
  /** Seconds. */
  duration?: number
  chapters?: Chapter[]
}

export interface Source {
  id: string
  name: string
  kind: SourceKind
  edition: Edition
  category: Category
  url: string
  homepage: string
  logo?: string
  nowPlaying?: NowPlaying
  library?: Library
  items?: ListItem[]
  levels?: Level[]
  cors?: boolean
  external?: boolean
  /** A channel that is no longer broadcast: it stays for what it offers on demand. */
  noSignal?: boolean
}

export interface FeedItem {
  id: string
  sourceId: string
  title: string
  link: string
  summary: string
  date?: string
  audioUrl?: string
  image?: string
  videoId?: string
  views?: number
  duration?: string
  chapters?: Chapter[]
}

export interface Track {
  id: string
  title: string
  subtitle?: string
  url: string
  live: boolean
  video?: boolean
  link?: string
  logo?: string
  /** Id of the source it is an episode of, to open everything that source published. */
  channel?: string
  nowPlaying?: NowPlaying
  /** Vault account used to play it (Spotify). */
  account?: string
  /** A favorite saved as a web page: the player cannot play its address. */
  page?: boolean
  /** YouTube video, or player of its publisher, to show in the player instead. */
  videoId?: string
  embed?: string
  /** Where the video of a programme of a media library is asked for. */
  detail?: string
}
