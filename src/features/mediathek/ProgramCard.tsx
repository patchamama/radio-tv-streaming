import { sharedTrack } from '../../shared/share/link'
import { ShareButton } from '../../shared/share/ShareButton'
import { useQuery } from '@tanstack/react-query'
import { CardImage } from '../../shared/components/CardImage'
import { DownloadButton } from '../../shared/offline/DownloadButton'
import { ArticleLink } from '../../shared/components/ArticleLink'
import { NowBadge, usePlayingCard } from '../../shared/components/NowBadge'
import { PlayButton } from '../../shared/components/PlayButton'
import { formatWhen } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { FavoriteButton } from '../../shared/library/FavoriteButton'
import { usePlayer } from '../../shared/player/store'
import type { Source, Track } from '../../shared/types'
import { programDetail } from '../../shared/ard'
import type { Program } from './providers'

export function ProgramCard({ program, source }: { program: Program; source: Source }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const detail = useQuery({ queryKey: ['program', program.detail], queryFn: () => programDetail(program.detail!), enabled: !!program.detail, staleTime: 30 * 60_000, retry: false })
  const description = program.description ?? detail.data?.description
  const video = program.video ?? detail.data?.video
  const track = video ? { id: program.id, title: program.title, subtitle: source.name, url: video, live: false, video: true, link: program.link, logo: program.cover } : null
  const page: Track = { id: program.id, title: program.title, subtitle: source.name, url: program.link, live: false, page: true, logo: program.cover, detail: program.detail }
  const embed = track ? undefined : program.embed
  const playing = usePlayingCard(video ?? (embed && program.link))
  const watching = usePlayer((s) => !!embed && s.track?.embed === embed)
  return (
    <li className={`card relative flex flex-col overflow-hidden${playing.className}`} aria-current={playing.current}>
      {playing.on && <NowBadge />}
      <FavoriteButton track={track ?? page} corner />
      <CardImage src={program.cover} />
      <h3 className={`font-semibold${program.cover ? '' : ' pr-12'}`}>{program.title}</h3>
      {program.subtitle && <p className="text-sm font-medium text-accent-text">{program.subtitle}</p>}
      <p className="text-sm opacity-70">{[formatWhen(program.date, lang), program.duration].filter(Boolean).join(' — ')}</p>
      {description && <p className="mt-1 line-clamp-4 text-sm" title={description}>{description}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
        {track && <PlayButton label={`${t('watch')} ${program.title}`} name={program.title} url={track.url} onClick={() => usePlayer.getState().play(track)} />}
        {embed && !watching && <PlayButton label={`${t('watch')} ${program.title}`} onClick={() => usePlayer.getState().play({ ...page, embed })} />}
        {track && <DownloadButton track={track} />}
        <ArticleLink href={program.link} title={program.title} />
        <ShareButton item={track ? sharedTrack(track) : { title: program.title, from: source.name, embed, page: program.link }} />
      </div>
    </li>
  )
}
