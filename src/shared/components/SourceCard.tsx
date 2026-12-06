import { sharedTrack } from '../share/link'
import { ShareButton } from '../share/ShareButton'
import type { ReactNode } from 'react'
import { HideButton } from '../catalog/HideButton'
import { isLive, sourceTrack } from '../catalog/source-track'
import { formatWhen } from '../format'
import { usePrefs, useT } from '../i18n/prefs'
import { FavoriteButton } from '../library/FavoriteButton'
import type { FeedItem, Source } from '../types'
import { CardImage } from './CardImage'
import { Icon } from './Icon'
import { LibraryLink } from './LibraryLink'
import { LiveNow } from './LiveNow'
import { Logo } from './Logo'
import { Marquee } from './Marquee'
import { NowBadge, usePlayingCard } from './NowBadge'

export function SourceCard({ source, latest, move, children }: { source: Source; latest?: FeedItem; move?: { earlier?: () => void; later?: () => void }; children?: ReactNode }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const playing = usePlayingCard(source.url)
  const live = isLive(source)
  return (
    <li className={`card relative${playing.className}`} aria-current={playing.current}>
      {playing.on && <NowBadge />}
      <FavoriteButton track={sourceTrack(source)} corner />
      <CardImage />
      <div className="flex items-center gap-3 pr-12">
        <Logo src={source.logo} name={source.name} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold"><Marquee text={source.items ? `${source.name} (${source.items.length})` : source.name} /></h3>
          <p className="text-sm opacity-70">
            {[source.category !== 'music' && source.edition, t(`cat.${source.category}`), source.levels?.join(' · ')].filter(Boolean).join(' — ')}
          </p>
        </div>
      </div>
      {live && <LiveNow guide={source.nowPlaying} />}
      {source.noSignal && <p className="mt-1 text-sm">{t('noSignal')}</p>}
      {latest && (
        <p className="mt-1 flex min-w-0 gap-2 text-xs opacity-70">
          <span className="shrink-0">{t('latest')}: {formatWhen(latest.date, lang)}</span>
          <Marquee text={latest.title} className="flex-1" />
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {children}
        {source.noSignal && source.library && <a className="btn" href={`#mediathek/${encodeURIComponent(source.id)}`}>{t('watchVideos')}</a>}
        {source.library && <LibraryLink source={source} />}
        <a className="icon-action" href={source.homepage} target="_blank" rel="noreferrer" aria-label={`${t('site')}: ${source.name}`} title={t('site')}>
          <Icon name="web" />
        </a>
        <HideButton source={source} />
        {move && (
          <span className="flex items-center gap-1" role="group" aria-label={`${t('reorder')}: ${source.name}`}>
            <button type="button" className="icon-action" disabled={!move.earlier} onClick={move.earlier} aria-label={`${t('moveEarlier')}: ${source.name}`} title={t('moveEarlier')}><span aria-hidden="true">↑</span></button>
            <button type="button" className="icon-action" disabled={!move.later} onClick={move.later} aria-label={`${t('moveLater')}: ${source.name}`} title={t('moveLater')}><span aria-hidden="true">↓</span></button>
          </span>
        )}
        <ShareButton item={live ? sharedTrack(sourceTrack(source)) : { title: source.name, logo: source.logo, page: source.homepage, channel: source.id }} />
      </div>
    </li>
  )
}
