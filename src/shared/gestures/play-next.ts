import { neighboursOf } from '../player/neighbours'
import { usePlayer } from '../player/store'
import type { Source } from '../types'

/**
 * Plays what follows, in its channel, the entry being heard. False when what sounds belongs to
 * no channel that can be read; at the last entry nothing changes.
 */
export async function playNextOfActive(sources: Source[]): Promise<boolean> {
  const track = usePlayer.getState().track
  // Live stations are left to the cards on screen.
  if (!track || track.live) return false
  const found = await neighboursOf(track, sources, '')
  if (!found) return false
  // Something else may have been chosen while the list was on its way.
  if (found.next && usePlayer.getState().track?.url === track.url) usePlayer.getState().play(found.next)
  return true
}
