import type { Source, Track } from '../types'

/** What a source is as a favorite: a live channel can be played, the others open their page. */
export function sourceTrack(source: Source): Track {
  const live = source.kind === 'radio' || source.kind === 'tv'
  return live
    ? { id: source.id, title: source.name, url: source.url, live: true, video: source.kind === 'tv', logo: source.logo, nowPlaying: source.nowPlaying }
    : { id: source.id, title: source.name, url: source.homepage, live: false, page: true, logo: source.logo }
}
