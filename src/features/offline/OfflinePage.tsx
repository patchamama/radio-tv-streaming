import { sharedTrack } from '../../shared/share/link'
import { ShareButton } from '../../shared/share/ShareButton'
import { useEffect } from 'react'
import { ChannelLink } from '../../shared/components/ChannelLink'
import { Icon } from '../../shared/components/Icon'
import { Logo } from '../../shared/components/Logo'
import { Marquee } from '../../shared/components/Marquee'
import { NowBadge, usePlayingCard } from '../../shared/components/NowBadge'
import { PlayButton } from '../../shared/components/PlayButton'
import { formatWhen } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { DownloadButton } from '../../shared/offline/DownloadButton'
import { isPinned, KEEP, useSaved, type Saved } from '../../shared/offline/saved'
import { usePlayer } from '../../shared/player/store'
import { useRecordings } from '../../shared/recording/store'
import { Recordings } from './Recordings'

export function OfflinePage() {
  const t = useT()
  const items = useSaved((s) => s.items)
  const auto = useSaved((s) => s.auto)
  const recorded = useRecordings((s) => Object.keys(s.items).length > 0)
  useEffect(() => {
    void useSaved.getState().check()
  }, [])
  const list = Object.values(items).sort((a, b) => b.at - a.at)
  const groups = [
    { title: t('pinned'), list: list.filter(isPinned) },
    { title: t('playedRecently'), list: list.filter((s) => !isPinned(s)) },
  ]
  return (
    <>
      <h2 className="mb-1 text-lg font-semibold">{t('nav.offline')}{list.length > 0 && ` (${list.length})`}</h2>
      <p className="mb-2 text-sm opacity-70">{t('offlineHelp')}</p>
      <label className="mb-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={auto} onChange={(e) => useSaved.setState({ auto: e.target.checked })} />
        {t('autoSave').replace('{count}', String(KEEP))}
      </label>
      <Recordings />
      {!list.length && !recorded && <p className="opacity-70">{t('nothingSaved')}</p>}
      {groups.filter((g) => g.list.length > 0).map((group) => (
        <section key={group.title} className="mb-4">
          <h3 className="mb-2 font-semibold">{group.title} ({group.list.length})</h3>
          <ul className="cards">
            {group.list.map((saved) => (
              <SavedCard key={saved.track.url} saved={saved} />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

function SavedCard({ saved }: { saved: Saved }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const { track, at } = saved
  const playing = usePlayingCard(track.url)
  return (
    <li className={`card relative${playing.className}`} aria-current={playing.current}>
      {playing.on && <NowBadge />}
      <div className="flex items-center gap-3">
        <Logo src={track.logo} name={track.title} />
        <div className="min-w-0 flex-1">
          <h4 className="font-semibold"><Marquee text={track.title} /></h4>
          <p className="truncate text-sm opacity-70">{[track.subtitle, at > 0 && formatWhen(new Date(at).toISOString(), lang)].filter(Boolean).join(' — ')}</p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <PlayButton label={`${t('play')} ${track.title}`} name={track.title} url={track.url} onClick={() => usePlayer.getState().play(track)} />
        <DownloadButton track={track} />
        {!isPinned(saved) && (
          <button type="button" className="icon-action" aria-label={`${t('deleteCopy')}: ${track.title}`} title={t('deleteCopy')} onClick={() => void useSaved.getState().drop(track.url)}>
            <Icon name="trash" />
          </button>
        )}
        {track.channel && <ChannelLink id={track.channel} name={track.subtitle ?? track.title} />}
        <ShareButton item={sharedTrack(track)} />
      </div>
    </li>
  )
}
