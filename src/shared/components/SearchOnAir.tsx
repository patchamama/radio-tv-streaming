import { useT } from '../i18n/prefs'
import { useNowPlaying } from '../now-playing'
import { useStreamTitle } from '../stream-title'
import type { NowPlaying } from '../types'
import { Icon } from './Icon'

/** The addresses that search a text on each service. */
export const searchAddress = {
  spotify: (text: string) => `https://open.spotify.com/search/${encodeURIComponent(text)}`,
  youtube: (text: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(text)}`,
}

function Links({ text }: { text: string }) {
  const t = useT()
  return (
    <div className="flex items-center gap-2" role="group" aria-label={text}>
      {(['spotify', 'youtube'] as const).map((service) => {
        const label = t(service === 'spotify' ? 'searchSpotify' : 'searchYoutube').replace('{text}', text)
        return (
          <a key={service} className="icon-action" href={searchAddress[service](text)} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
            <Icon name={service} />
          </a>
        )
      })}
    </div>
  )
}

const FromGuide = ({ guide }: { guide: NowPlaying }) => {
  const title = useNowPlaying(guide)?.title
  return title ? <Links text={title} /> : null
}

const FromStream = ({ url }: { url: string }) => {
  const title = useStreamTitle(url)
  return title ? <Links text={title} /> : null
}

/** Where what is on air is known, one link to search it on Spotify and one on YouTube. */
export function SearchOnAir({ guide, stream }: { guide?: NowPlaying; stream?: string }) {
  return guide ? <FromGuide guide={guide} /> : stream ? <FromStream url={stream} /> : null
}
