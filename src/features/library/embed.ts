import type { Track } from '../../shared/types'

/** The players other publishers offer that the app is allowed to show. */
const PLAYERS = ['https://www.arte.tv/embeds/', 'https://secure-embed.rtve.es/']

/**
 * The player of a favourite saved as a page: single programmes of ARTE and RTVE are told by their id, what Spotify has by its address,
 * and what was received by a link carries the address of its player as id.
 */
export function embedOf({ id, url, page }: Track): string | undefined {
  if (!page) return
  if (PLAYERS.some((start) => id.startsWith(start))) return id
  const spotify = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]+\/)?(episode|show|track|album|playlist)\/([A-Za-z0-9]+)/.exec(url)
  if (spotify) return `https://open.spotify.com/embed/${spotify[1]}/${spotify[2]}`
  const arte = /^arte:(\d{6}-\d{3}-[AF])$/.exec(id)?.[1]
  if (arte) {
    const language = /arte\.tv\/(de|fr|en|es|it|pl)\//.exec(url)?.[1] ?? 'de'
    return `https://www.arte.tv/embeds/${language}/${arte}?autoplay=true`
  }
  const rtve = /^rtve:(\d+)$/.exec(id)?.[1]
  if (rtve) return `https://secure-embed.rtve.es/drmn/embed/video/${rtve}`
}
