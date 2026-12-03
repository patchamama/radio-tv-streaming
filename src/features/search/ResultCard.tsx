import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { archiveFiles } from '../../shared/archive'
import { ItemCard } from '../../shared/components/ItemCard'
import { parseFeed } from '../../shared/feeds/parse'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { FavoriteButton } from '../../shared/library/FavoriteButton'
import { usePlayer } from '../../shared/player/store'
import { FileList } from '../../shared/components/FileList'
import type { Result } from './providers'

export function ResultCard({ result: r }: { result: Result }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const play = usePlayer((s) => s.play)
  const [open, setOpen] = useState(false)
  const [embed, setEmbed] = useState(false)
  const episodes = useQuery({
    queryKey: ['feed', r.feedUrl],
    enabled: open && !!r.feedUrl,
    queryFn: async () => {
      const res = await fetch(r.feedUrl!)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return parseFeed(await res.text(), r.id, 15)
    },
  })
  const files = useQuery({ queryKey: ['archive', r.archiveId], enabled: open && !!r.archiveId, queryFn: () => archiveFiles(r.archiveId!) })
  const meta = [
    r.subtitle,
    r.date && new Date(r.date).toLocaleDateString(lang, { dateStyle: 'medium' }),
    r.plays !== undefined && `${r.plays.toLocaleString(lang)} ${t('plays')}`,
    r.duration,
    r.episodes !== undefined && `${r.episodes} ${t('episodes')}`,
    r.subscribers !== undefined && `${r.subscribers.toLocaleString(lang)} ${t('subscribers')}`,
  ].filter(Boolean)
  return (
    <li className="card">
      <h4 className="font-semibold">{r.title}</h4>
      <p className="text-sm opacity-70">{meta.join(' — ')}</p>
      {r.summary && <p className="mt-1 line-clamp-3 text-sm">{r.summary}</p>}
      {embed && r.videoId && (
        <iframe className="mt-2 aspect-video w-full rounded" title={r.title} allow="autoplay; fullscreen"
          src={`https://www.youtube-nocookie.com/embed/${r.videoId}?autoplay=1`} />
      )}
      {embed && r.embedUrl && <iframe className="mt-2 h-40 w-full rounded" title={r.title} allow="autoplay; encrypted-media" src={r.embedUrl} />}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {r.track && <button className="btn-primary" aria-label={`${t('play')} ${r.title}`} onClick={() => play(r.track!)}>▶ {t('play')}</button>}
        {(r.videoId || r.embedUrl) && !embed && (
          <button className="btn-primary" onClick={() => { usePlayer.getState().stop(); setEmbed(true) }}>▶ {t('play')}</button>
        )}
        {(r.feedUrl || r.archiveId) && (
          <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>{t('episodes')}</button>
        )}
        {r.track && <FavoriteButton track={r.track} />}
        {r.link && <a className="link text-sm" href={r.link} target="_blank" rel="noreferrer">{t('open')}</a>}
      </div>
      {open && (
        <>
          {(episodes.isError || files.isError) && <p role="status" className="mt-2 text-sm">{t('loadError')}</p>}
          {episodes.data && <ul className="mt-2 space-y-2">{episodes.data.map((i) => <ItemCard key={i.id} item={i} sourceName={r.title} />)}</ul>}
          {files.data && <FileList id={r.id} title={r.title} link={r.link} files={files.data} />}
        </>
      )}
    </li>
  )
}
