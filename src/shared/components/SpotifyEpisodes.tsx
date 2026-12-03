import { useQuery } from '@tanstack/react-query'
import { useT } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { spotifyEpisodes } from '../spotify-play'

/** Episodes of a Spotify show, to pick the one to play. */
export function SpotifyEpisodes({ show, account, market, title }: { show: string; account: string; market: string; title: string }) {
  const t = useT()
  const play = usePlayer((s) => s.play)
  const episodes = useQuery({ queryKey: ['spotify-show', show, account, market], queryFn: () => spotifyEpisodes(show, account, market, title) })
  if (episodes.isError) return <p role="status" className="mt-2 text-sm">{t('spotify.auth')}</p>
  return (
    <ol className="mt-2 max-h-72 space-y-1 overflow-auto">
      {episodes.data?.map((e) => (
        <li key={e.id}>
          <button type="button" className="btn w-full text-left" onClick={() => play(e.track!)}>
            ▶ {e.title} <span className="opacity-70">{e.duration}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}
