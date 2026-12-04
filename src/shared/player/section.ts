import type { Source, SourceKind, Track } from '../types'

const SECTION: Record<SourceKind, string> = { radio: 'radio', tv: 'tv', news: 'news', podcast: 'podcast', youtube: 'youtube', audiobook: 'audiobooks' }

export const sectionOfKind = (kind: SourceKind) => SECTION[kind]

/** The menu entry a track belongs to: that of its source; without one, where it was chosen. */
export function sectionOf(track: Track | null, sources: Source[], origin: string): string {
  if (!track) return ''
  const source = sources.find((s) => s.id === (track.live ? track.id : track.channel))
  if (source) return SECTION[source.kind]
  // Programs on demand are reached from the television channels.
  return origin === 'mediathek' ? 'tv' : origin
}
