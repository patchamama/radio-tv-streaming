import { useEffect } from 'react'
import { create } from 'zustand'
import { filterSources } from '../catalog/filter'
import { isLive, sourceTrack } from '../catalog/source-track'
import { channelEntries } from '../feeds/channel'
import { usePrefs } from '../i18n/prefs'
import { isLocalMusic } from '../music/local'
import { songTrack, useMusic } from '../music/store'
import type { Edition, FeedItem, Source, Track } from '../types'
import { usePlayer } from './store'

export interface Neighbours {
  next?: Track
  previous?: Track
}

/**
 * What comes after and before the track: for an episode, in the list of its channel; for a live
 * station, among those of its kind. Null when it belongs to neither.
 */
export async function neighboursOf(track: Track, sources: Source[], edition: Edition | ''): Promise<Neighbours | null> {
  if (track.live) {
    const own = sources.find((s) => s.id === track.id)
    if (!own) return null
    const list = filterSources(sources, { kinds: [own.kind], edition }).filter(isLive)
    const at = list.findIndex((s) => s.id === own.id)
    if (at < 0 || list.length < 2) return null
    const around = (step: number) => sourceTrack(list[(at + step + list.length) % list.length])
    return { next: around(1), previous: around(-1) }
  }
  if (isLocalMusic(track.url)) {
    const songs = useMusic.getState().songs.map(songTrack)
    const at = songs.findIndex((s) => s.url === track.url)
    return at < 0 ? null : { next: songs[at + 1], previous: songs[at - 1] }
  }
  const source = track.channel ? sources.find((s) => s.id === track.channel) : undefined
  if (!source) return null
  const entries = await channelEntries(source).then((all) => all.filter((e) => e.audioUrl), () => [])
  const at = entries.findIndex((e) => e.id === track.id || e.audioUrl === track.url)
  if (at < 0) return null
  const toTrack = (e?: FeedItem): Track | undefined =>
    e && { id: e.id, title: e.title, subtitle: source.name, url: e.audioUrl!, live: false, link: e.link, logo: source.logo, channel: source.id }
  return { next: toTrack(entries[at + 1]), previous: toTrack(entries[at - 1]) }
}

/** Worked out as soon as a track starts: a locked phone must answer its buttons at once. */
export const useNeighbours = create<Neighbours & { url: string }>()(() => ({ url: '' }))

export function useFollowTrack(sources: Source[] | undefined) {
  const track = usePlayer((s) => s.track)
  const edition = usePrefs((s) => s.edition)
  const known = sources?.map((s) => s.id).join()
  useEffect(() => {
    let over = false
    useNeighbours.setState({ url: '', next: undefined, previous: undefined })
    if (track && sources) {
      void neighboursOf(track, sources, edition).then((found) => {
        if (!over && found) useNeighbours.setState({ url: track.url, ...found })
      })
    }
    return () => {
      over = true
    }
    // The catalog is rebuilt on every render; its ids say whether it changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track, edition, known])
}
