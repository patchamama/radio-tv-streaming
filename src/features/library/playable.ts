import { archiveFiles } from '../../shared/archive'
import { ARD, programDetail } from '../../shared/ard'
import type { Track } from '../../shared/types'
import { embedOf } from './embed'

const YOUTUBE = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/
const ARCHIVE = /^https:\/\/archive\.org\/details\/([^/?#]+)/

export const archiveId = (track: Track) => (track.page ? ARCHIVE.exec(track.url)?.[1] : undefined)

async function found(track: Track): Promise<Track | null> {
  const { id, title, subtitle, logo, url } = track
  const common = { id, title, subtitle, logo, link: url, live: false }
  const book = archiveId(track)
  if (book) {
    const [first] = await archiveFiles(decodeURIComponent(book))
    return first ? { ...common, title: `${title} — ${first.title}`, url: first.url, video: first.video } : null
  }
  const { video } = await programDetail(track.detail!)
  return video ? { ...common, url: video, video: true } : null
}

/**
 * How to play a favourite in the player, or nothing when it is only something to read. Answers the
 * track at once, or after asking its publisher where the sound or the picture is.
 */
export function playable(track: Track): (() => Track | Promise<Track | null>) | undefined {
  if (!track.page) return () => track
  const videoId = YOUTUBE.exec(track.url)?.[1]
  if (videoId) return () => ({ ...track, videoId })
  const embed = embedOf(track)
  if (embed) return () => ({ ...track, embed })
  if (archiveId(track) || track.detail?.startsWith(ARD)) return () => found(track)
}
