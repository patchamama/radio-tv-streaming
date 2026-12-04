import { sourceTrack } from '../catalog/source-track'
import { useT } from '../i18n/prefs'
import { RecordActions } from '../recording/RecordActions'
import { usePlayer } from '../player/store'
import type { Source } from '../types'
import { PlayButton } from './PlayButton'

/** Play button of a live radio or TV channel. */
export function LiveActions({ source }: { source: Source }) {
  const t = useT()
  const play = usePlayer((s) => s.play)
  if (source.noSignal) return null
  return (
    <>
      <PlayButton label={`${t(source.kind === 'tv' ? 'watch' : 'listen')} ${source.name}`} name={source.name} url={source.url} onClick={() => play(sourceTrack(source))} />
      <RecordActions track={sourceTrack(source)} />
    </>
  )
}
