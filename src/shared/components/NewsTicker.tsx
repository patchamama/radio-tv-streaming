import { useState } from 'react'
import { useCatalog } from '../catalog/useCatalog'
import { useFeeds } from '../feeds/useFeeds'
import { usePrefs, useT } from '../i18n/prefs'
import type { FeedItem, Track } from '../types'
import { Icon } from './Icon'

/** Pixels per second of each choice. */
const SPEED = { slow: 30, normal: 55, fast: 95 } as const
const HEADLINES = 16
const CHARACTER = 7.5

/** The latest headlines on two moving lines, in the language of what is playing. */
export function NewsTicker({ track }: { track: Track }) {
  return usePrefs((s) => s.ticker) ? <Headlines track={track} /> : null
}

function Headlines({ track }: { track: Track }) {
  const t = useT()
  const chosen = usePrefs((s) => s.edition)
  const speed = SPEED[usePrefs((s) => s.tickerSpeed)]
  const [paused, setPaused] = useState(false)
  const catalog = useCatalog().data ?? []
  const edition = catalog.find((s) => s.url === track.url || s.id === track.id)?.edition ?? (chosen || 'de')
  const { items } = useFeeds(catalog.filter((s) => s.kind === 'news' && s.edition === edition))
  const latest = [...new Map(items.map((i) => [i.title, i])).values()].slice(0, HEADLINES)
  if (!latest.length) return null
  const lines = [latest.filter((_, n) => n % 2 === 0), latest.filter((_, n) => n % 2 === 1)].filter((line) => line.length)
  return (
    <div role="group" aria-label={t('headlines')} className={`ticker flex w-full items-center gap-2${paused ? ' ticker-paused' : ''}`}>
      <div className="min-w-0 flex-1 text-sm">
        {lines.map((line, n) => (
          <Line key={n} items={line} seconds={(Math.max(60, line.reduce((sum, i) => sum + i.title.length + 4, 0)) * CHARACTER) / speed} />
        ))}
      </div>
      <button type="button" className="btn ticker-pause shrink-0" aria-pressed={paused} aria-label={t('pauseHeadlines')} title={t('pauseHeadlines')} onClick={() => setPaused(!paused)}>
        <Icon name={paused ? 'play' : 'pause'} />
      </button>
    </div>
  )
}

function Line({ items, seconds }: { items: FeedItem[]; seconds: number }) {
  const list = (copy: boolean) => (
    // The second copy only closes the loop: it is hidden from keyboards and screen readers.
    <ul className={`ticker-list${copy ? ' ticker-copy' : ''}`} aria-hidden={copy || undefined}>
      {items.map((i) => (
        <li key={i.id}>
          <a href={/^https?:\/\//i.test(i.link) ? i.link : undefined} target="_blank" rel="noreferrer" tabIndex={copy ? -1 : undefined}>{i.title}</a>
        </li>
      ))}
    </ul>
  )
  return (
    <div className="ticker-window">
      <div className="ticker-strip" style={{ animationDuration: `${seconds}s` }}>
        {list(false)}
        {list(true)}
      </div>
    </div>
  )
}
