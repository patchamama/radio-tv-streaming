import { useEffect } from 'react'
import { Logo } from '../../shared/components/Logo'
import { Marquee } from '../../shared/components/Marquee'
import { NowBadge, usePlayingCard } from '../../shared/components/NowBadge'
import { PlayButton } from '../../shared/components/PlayButton'
import { formatWhen } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { DownloadButton } from '../../shared/offline/DownloadButton'
import { useSaved, type Saved } from '../../shared/offline/saved'
import { usePlayer } from '../../shared/player/store'

export function OfflinePage() {
  const t = useT()
  const items = useSaved((s) => s.items)
  useEffect(() => {
    void useSaved.getState().check()
  }, [])
  const list = Object.values(items).sort((a, b) => b.at - a.at)
  return (
    <>
      <h2 className="mb-1 text-lg font-semibold">{t('nav.offline')}{list.length > 0 && ` (${list.length})`}</h2>
      <p className="mb-3 text-sm opacity-70">{t('offlineHelp')}</p>
      {!list.length && <p className="opacity-70">{t('nothingSaved')}</p>}
      <ul className="cards">
        {list.map((saved) => (
          <SavedCard key={saved.track.url} saved={saved} />
        ))}
      </ul>
    </>
  )
}

function SavedCard({ saved: { track, at } }: { saved: Saved }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const playing = usePlayingCard(track.url)
  return (
    <li className={`card relative${playing.className}`} aria-current={playing.current}>
      {playing.on && <NowBadge />}
      <div className="flex items-center gap-3">
        <Logo src={track.logo} name={track.title} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold"><Marquee text={track.title} /></h3>
          <p className="truncate text-sm opacity-70">{[track.subtitle, at > 0 && formatWhen(new Date(at).toISOString(), lang)].filter(Boolean).join(' — ')}</p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <PlayButton label={`${t('play')} ${track.title}`} onClick={() => usePlayer.getState().play(track)} />
        <DownloadButton track={track} />
      </div>
    </li>
  )
}
