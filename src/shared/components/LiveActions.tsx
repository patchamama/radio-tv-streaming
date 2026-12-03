import { useT } from '../i18n/prefs'
import { FavoriteButton } from '../library/FavoriteButton'
import { usePlayer } from '../player/store'
import type { Source } from '../types'
import { PlayButton } from './PlayButton'

/** Play and favorite buttons of a live radio or TV channel. */
export function LiveActions({ source }: { source: Source }) {
  const t = useT()
  const play = usePlayer((s) => s.play)
  const video = source.kind === 'tv'
  const track = { id: source.id, title: source.name, url: source.url, live: true, video }
  return (
    <>
      <PlayButton label={`${t(video ? 'watch' : 'listen')} ${source.name}`} onClick={() => play(track)} />
      <FavoriteButton track={track} />
    </>
  )
}
