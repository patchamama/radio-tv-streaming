import { sourceTrack } from '../catalog/source-track'
import { useT } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import type { Source } from '../types'
import { Icon } from './Icon'
import { PlayButton } from './PlayButton'

/** Play button of a live radio or TV channel. */
export function LiveActions({ source }: { source: Source }) {
  const t = useT()
  const play = usePlayer((s) => s.play)
  return (
    <>
      <PlayButton label={`${t(source.kind === 'tv' ? 'watch' : 'listen')} ${source.name}`} onClick={() => play(sourceTrack(source))} />
      {source.library && (
        <a className="icon-action" href={`#mediathek/${encodeURIComponent(source.id)}`} aria-label={`${t('mediathek')}: ${source.name}`} title={t('mediathek')}>
          <Icon name="mediathek" />
        </a>
      )}
    </>
  )
}
