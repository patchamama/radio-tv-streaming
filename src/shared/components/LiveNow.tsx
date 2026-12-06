import { useT } from '../i18n/prefs'
import { useNowPlaying } from '../now-playing'
import { useStreamTitle } from '../stream-title'
import type { NowPlaying } from '../types'
import { Marquee } from './Marquee'

/** "On air" line: a pulsing dot and the title being broadcast, when the station publishes it. */
export function LiveNow({ guide, stream }: { guide?: NowPlaying; stream?: string }) {
  const t = useT()
  return (
    <p className="mt-1 flex min-w-0 items-center gap-2 text-sm">
      <span className="flex shrink-0 items-center gap-1.5 text-xs font-bold uppercase text-red-700 dark:text-red-400">
        <span aria-hidden="true" className="live-dot" />
        {t('live')}
      </span>
      {guide ? <OnAir guide={guide} /> : stream && <OnStream url={stream} />}
    </p>
  )
}

function OnAir({ guide }: { guide: NowPlaying }) {
  const current = useNowPlaying(guide)
  return current && <Marquee text={current.title} className="flex-1 font-medium" />
}

/** Where no guide is published, what the station says inside its own stream. */
function OnStream({ url }: { url: string }) {
  const title = useStreamTitle(url)
  return title && <Marquee text={title} className="flex-1 font-medium" />
}
