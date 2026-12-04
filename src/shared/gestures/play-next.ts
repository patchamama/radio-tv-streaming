import { channelEntries } from '../feeds/channel'
import { usePlayer } from '../player/store'
import type { Source } from '../types'

/**
 * Plays what follows, in its channel, the entry being heard. False when what sounds belongs to
 * no channel that can be read; at the last entry nothing changes.
 */
export async function playNextOfActive(sources: Source[]): Promise<boolean> {
  const track = usePlayer.getState().track
  const source = track?.channel ? sources.find((s) => s.id === track.channel) : undefined
  if (!track || !source) return false
  const entries = await channelEntries(source).then((all) => all.filter((e) => e.audioUrl), () => [])
  const at = entries.findIndex((e) => e.id === track.id || e.audioUrl === track.url)
  if (at < 0) return false
  const next = entries[at + 1]
  // Something else may have been chosen while the list was on its way.
  if (next && usePlayer.getState().track?.url === track.url) {
    usePlayer.getState().play({ id: next.id, title: next.title, subtitle: source.name, url: next.audioUrl!, live: false, link: next.link, logo: source.logo, channel: source.id })
  }
  return true
}
