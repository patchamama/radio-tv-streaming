import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { FeedPage } from './features/news/FeedPage'
import { SettingsPage } from './features/settings/SettingsPage'
import { TranscriptPanel } from './features/transcription/TranscriptPanel'
import { SearchPage } from './features/search/SearchPage'
import { AudiobooksPage } from './features/audiobooks/AudiobooksPage'
import { LibraryPage } from './features/library/LibraryPage'
import { LivePage } from './features/live/LivePage'
import { LANGS, type Lang, type MessageKey } from './shared/i18n/messages'
import { usePrefs, useT } from './shared/i18n/prefs'
import { OfflineNotice } from './shared/offline/OfflineNotice'
import { PlayerBar } from './shared/player/PlayerBar'
import { usePlayer } from './shared/player/store'
import { handleSpotifyRedirect } from './shared/spotify'

const PAGES = {
  radio: () => <LivePage kind="radio" />,
  tv: () => <LivePage key="tv" kind="tv" />,
  news: () => <FeedPage key="news" kind="news" />,
  podcast: () => <FeedPage key="podcast" kind="podcast" />,
  youtube: () => <FeedPage key="youtube" kind="youtube" />,
  audiobooks: () => <AudiobooksPage />,
  search: () => <SearchPage />,
  library: () => <LibraryPage />,
  settings: () => <SettingsPage />,
} as const
type Page = keyof typeof PAGES

const fromHash = (): Page => {
  const page = window.location.hash.slice(1)
  return page in PAGES ? (page as Page) : 'radio'
}

function Shell() {
  const t = useT()
  const { lang, setLang } = usePrefs()
  const playing = usePlayer((s) => !!s.track)
  const [page, setPage] = useState(fromHash)
  useEffect(() => {
    const onHash = () => setPage(fromHash())
    window.addEventListener('hashchange', onHash)
    void handleSpotifyRedirect()
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  const View = PAGES[page]
  return (
    <div className={`min-h-screen ${playing ? 'pb-64 xl:pb-4 xl:pr-[26rem]' : 'pb-4'}`}>
      <a className="skip" href="#content" onClick={(e) => { e.preventDefault(); document.getElementById('content')?.focus() }}>{t('skip')}</a>
      <OfflineNotice />
      <header className="border-b border-slate-300 dark:border-slate-700">
        <div className="mx-auto flex max-w-[110rem] flex-wrap items-center gap-4 p-4">
          <h1 className="text-xl font-bold">
            Radio TV Streaming <span className="text-sm font-normal opacity-60">v{__APP_VERSION__}</span>
          </h1>
          <nav className="order-last flex w-full flex-wrap gap-1 md:order-none md:w-auto md:flex-1">
            {(Object.keys(PAGES) as Page[]).map((p) => (
              <a key={p} href={`#${p}`} aria-current={p === page ? 'page' : undefined} className="tab">
                {t(`nav.${p}` as MessageKey)}
              </a>
            ))}
          </nav>
          <label className="ml-auto text-sm">
            {t('language')}{' '}
            <select className="field" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
              {LANGS.map((l) => (
                <option key={l} value={l}>{l.toUpperCase()}</option>
              ))}
            </select>
          </label>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="mx-auto max-w-[110rem] p-4">
        <h2 className="sr-only">{t(`nav.${page}` as MessageKey)}</h2>
        <View />
      </main>
      <PlayerBar tools={(track) => <TranscriptPanel key={track.url} track={track} />} />
    </div>
  )
}

export function App() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 300_000, retry: 1, networkMode: 'offlineFirst' } } }))
  return (
    <QueryClientProvider client={client}>
      <Shell />
    </QueryClientProvider>
  )
}
