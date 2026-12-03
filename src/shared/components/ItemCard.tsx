import { useState } from 'react'
import { useT, usePrefs } from '../i18n/prefs'
import { FavoriteButton } from '../library/FavoriteButton'
import { usePlayer } from '../player/store'
import type { FeedItem } from '../types'

export function ItemCard({ item, sourceName }: { item: FeedItem; sourceName: string }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const play = usePlayer((s) => s.play)
  const [embed, setEmbed] = useState(false)
  const track = item.audioUrl
    ? { id: item.id, title: item.title, subtitle: sourceName, url: item.audioUrl, live: false, link: item.link }
    : null
  const meta = [
    sourceName,
    item.date && new Date(item.date).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' }),
    item.views !== undefined && `${item.views.toLocaleString(lang)} ${t('views')}`,
    item.duration,
  ].filter(Boolean)
  return (
    <li className="card">
      <h3 className="font-semibold">{item.title}</h3>
      <p className="text-sm opacity-70">{meta.join(' — ')}</p>
      {item.summary && <p className="mt-1 line-clamp-3 text-sm">{item.summary}</p>}
      {embed && (
        <iframe
          className="mt-2 aspect-video w-full rounded"
          src={`https://www.youtube-nocookie.com/embed/${item.videoId}?autoplay=1`}
          title={item.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        />
      )}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {track && (
          <button
            className="btn-primary"
            aria-label={`${t('listen')} ${item.title}`}
            onClick={() => play(track)}
          >
            ▶ {t('play')}
          </button>
        )}
        {item.videoId && !embed && (
          <button className="btn-primary" aria-label={`${t('watch')} ${item.title}`} onClick={() => { usePlayer.getState().stop(); setEmbed(true) }}>
            ▶ {t('play')}
          </button>
        )}
        {track && <FavoriteButton track={track} />}
        {item.link && <a className="link text-sm" href={item.link} target="_blank" rel="noreferrer">{t('open')}</a>}
      </div>
    </li>
  )
}
