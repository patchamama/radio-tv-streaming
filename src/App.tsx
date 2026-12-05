import { ThemeToggle } from './shared/components/ThemeToggle'
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { AllPage } from './features/all/AllPage'
import { FeedPage } from './features/news/FeedPage'
import { takeSourceFromAddress } from './features/settings/add-source'
import { SettingsPage } from './features/settings/SettingsPage'
import { TranscriptPanel } from './features/transcription/TranscriptPanel'
import { KeepScreen } from './shared/recording/KeepScreen'
import { isRecording, recordingId } from './shared/recording/files'
import { SavedTranscript } from './shared/recording/SavedTranscript'
import { useRecordings } from './shared/recording/store'
import { SearchPage } from './features/search/SearchPage'
import { AudiobooksPage } from './features/audiobooks/AudiobooksPage'
import { LibraryPage } from './features/library/LibraryPage'
import { MediathekPage } from './features/mediathek/MediathekPage'
import { LivePage } from './features/live/LivePage'
import { ChannelPage } from './features/channel/ChannelPage'
import { watchAutoSave } from './shared/offline/saved'
import { NightBadge } from './shared/alarm/NightBadge'
import { CarryOnNotice } from './shared/player/CarryOnNotice'
import { AlarmWatch } from './shared/alarm/AlarmWatch'
import { runAction } from './shared/gestures/actions'
import { useGestures } from './shared/gestures/store'
import { useGestureEvents } from './shared/gestures/useGestureEvents'
import { SharedPage } from './features/shared/SharedPage'
import { parseShared } from './shared/share/link'
import { knownSources } from './shared/share/origin'
import { OfflinePage } from './features/offline/OfflinePage'
import { useOnline } from './shared/offline/online'
import { HistoryPage } from './features/history/HistoryPage'
import { recordPlayback } from './shared/history/store'
import { available } from './shared/catalog/available'
import { useCatalog } from './shared/catalog/useCatalog'
import type { SourceKind } from './shared/types'
import type { MessageKey } from './shared/i18n/messages'
import { usePrefs, useT } from './shared/i18n/prefs'
import { OfflineNotice } from './shared/offline/OfflineNotice'
import { Icon } from './shared/components/Icon'
import { Labeled } from './shared/components/Labeled'
import { EditionMenu } from './shared/components/EditionMenu'
import { useRandom } from './shared/random'
import { NewsTicker } from './shared/components/NewsTicker'
import { NarrowContext, useNarrow } from './shared/components/narrow'
import { MenuLine } from './shared/components/MenuLine'
import { UpdateButton } from './shared/components/UpdateButton'
import { WhatsNew } from './shared/changelog/WhatsNew'
import { useFilterPanel } from './shared/components/filter-panel'
import { pageClass } from './shared/player/layout'
import { useAlarm } from './shared/alarm/store'
import { useCardSlot } from './shared/player/slot'
import { useFollowTrack } from './shared/player/neighbours'
import { PlayingMark } from './shared/player/PlayingMark'
import { sectionOf } from './shared/player/section'
import { PlayerBar } from './shared/player/PlayerBar'
import { usePlayer } from './shared/player/store'
import { applyTheme } from './shared/theme'
import { useVocabulary } from './shared/vocabulary/store'
import { VocabularyPage } from './features/vocabulary/VocabularyPage'
import { handleSpotifyRedirect } from './shared/spotify'

const PAGES = {
  all: () => <AllPage />,
  radio: () => <LivePage kind="radio" />,
  tv: () => <LivePage key="tv" kind="tv" />,
  news: () => <FeedPage key="news" kind="news" />,
  podcast: () => <FeedPage key="podcast" kind="podcast" />,
  youtube: () => <FeedPage key="youtube" kind="youtube" />,
  audiobooks: () => <AudiobooksPage />,
  search: () => <SearchPage />,
  library: () => <LibraryPage />,
  settings: () => <SettingsPage />,
  mediathek: () => <MediathekPage />,
  history: () => <HistoryPage />,
  vocabulary: () => <VocabularyPage />,
  offline: () => <OfflinePage />,
  shared: () => <SharedPage />,
  channel: () => <ChannelPage />,
} as const
type Page = keyof typeof PAGES

// Search and settings live as icons at the top right.
const NAV = ['all', 'radio', 'tv', 'news', 'podcast', 'youtube', 'audiobooks', 'vocabulary', 'library', 'history'] as const

// Audiobooks and the library have content of their own, whatever the catalog holds.
const CHANNELS = ['radio', 'tv', 'news', 'podcast', 'youtube'] as const

const FILTERED: Page[] = ['all', 'radio', 'tv', 'news', 'podcast', 'youtube', 'audiobooks']
const isPanel = (page: Page) => page === 'search' || page === 'settings' || page === 'offline'

const fromHash = (): Page => {
  takeSourceFromAddress()
  // A shared link carries its content in the query and opens on it until another page is chosen.
  if (!window.location.hash && parseShared(window.location.search)) return 'shared'
  const page = window.location.hash.slice(1).split('/')[0]
  return page in PAGES ? (page as Page) : 'radio'
}

/** Read before anything is saved: whether the app was already used in this browser. */
const RETURNING = !!localStorage.getItem('rg-prefs')

function Shell() {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const playing = usePlayer((s) => !!s.track)
  const online = useOnline((s) => s.online)
  const [page, setPage] = useState(fromHash)
  // The address to return to when search or settings are closed with their own icon.
  const [previous, setPrevious] = useState(() =>
    isPanel(fromHash()) ? 'radio' : window.location.hash.slice(1) || 'radio',
  )
  const filters = useFilterPanel()
  const pickRandom = useRandom((s) => s.pick)
  const menuExpanded = usePrefs((s) => s.menuExpanded)
  const edition = usePrefs((s) => s.edition)
  const { data: catalog, all: known } = useCatalog()
  useFollowTrack(known)
  const armed = useAlarm((s) => s.alarms.some((a) => a.enabled))
  useEffect(() => {
    knownSources.current = known ?? []
  })
  const sounding = usePlayer((s) => sectionOf(s.track, known ?? [], s.origin))
  const kinds = available(catalog ?? [], { edition }).kinds
  // A section without channels in this language is left out, unless it is the one open.
  const saving = useRecordings((r) => Object.values(r.items).some((i) => i.capture === 'on'))
  const showEmpty = usePrefs((s) => s.showEmpty)
  const hasContent = (p: string) => !catalog || !(CHANNELS as readonly string[]).includes(p) || kinds.has(p as SourceKind)
  const learning = useVocabulary((s) => Object.values(s.words).some((w) => !w.deleted))
  // The vocabulary is a section once there is a word in it.
  const sections = NAV.filter((p) => p === page || (p === 'vocabulary' ? learning : showEmpty || hasContent(p)))
  // Another language of the sources starts over: fresh data, and out of a section that has none.
  const client = useQueryClient()
  const shownEdition = useRef(edition)
  const emptyHere = !showEmpty && !hasContent(page)
  useEffect(() => {
    if (shownEdition.current === edition) return
    shownEdition.current = edition
    void client.invalidateQueries()
    if (emptyHere) window.location.hash = 'all'
    window.scrollTo?.({ top: 0 })
  }, [edition, emptyHere, client])
  // Which side the new section comes from after a swipe.
  const [slide, setSlide] = useState('')
  const goSection = (step: 1 | -1) => {
    const at = (sections as readonly string[]).indexOf(page)
    const next = at < 0 ? undefined : sections[at + step]
    if (!next) return
    setSlide(step > 0 ? 'from-right' : 'from-left')
    window.location.hash = next
    window.scrollTo?.({ top: 0 })
  }
  const gestureArea = useGestureEvents<HTMLElement>((gesture, area, touched) => runAction(useGestures.getState()[gesture], { area, section: goSection, sources: catalog ?? [], touched }))
  useEffect(() => recordPlayback(), [])
  useEffect(() => watchAutoSave(), [])
  useEffect(() => {
    const onHash = () => {
      setPage(fromHash())
      if (!isPanel(fromHash())) setPrevious(window.location.hash.slice(1) || 'radio')
    }
    window.addEventListener('hashchange', onHash)
    void handleSpotifyRedirect()
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  const { palette, mode, playerPosition, playerPanel } = usePrefs()
  const inCard = !!useCardSlot()
  useEffect(() => {
    applyTheme(palette, mode)
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    const update = () => applyTheme(palette, mode)
    media?.addEventListener('change', update)
    return () => media?.removeEventListener('change', update)
  }, [palette, mode])
  const header = useRef<HTMLElement>(null)
  const narrow = useNarrow(header)
  const View = PAGES[page]
  return (
    <div className={`min-h-screen ${playing ? (inCard ? 'pb-4' : pageClass(playerPosition, playerPanel)) : 'pb-4'}`}>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
      >
        {t('skip')}
      </a>
      <OfflineNotice />
      <CarryOnNotice />
      <AlarmWatch />
      <WhatsNew returning={RETURNING} />
      <NarrowContext value={narrow}>
        <header ref={header} className="banner" data-narrow={narrow || undefined}>
          <div className="mx-auto flex max-w-[110rem] flex-wrap items-center gap-4 p-4">
            <h1 className="text-xl font-extrabold tracking-tight">
              Radio TV Streaming{' '}
              <span className="rounded-full bg-black/25 px-2 py-0.5 text-xs font-medium">
                v{__APP_VERSION__}
              </span>
              <NightBadge />
              <UpdateButton />
            </h1>
            <button
              type="button"
              className={`top-button ml-auto aria-pressed:bg-white/25${narrow ? '' : ' md:order-last md:ml-0'}`}
              aria-pressed={!menuExpanded}
              aria-label={t('oneLine')}
              title={t('oneLine')}
              onClick={() => usePrefs.setState({ menuExpanded: !menuExpanded })}
            >
              <Icon name={menuExpanded ? 'fold' : 'unfold'} />
            </button>
            <MenuLine folded={!menuExpanded} current={page}>
              <div
                className={`flex items-center gap-1 ${menuExpanded ? 'menu-open w-full flex-wrap' : 'w-max min-w-full'}`}
              >
                <nav className="contents">
                  {sections.map((p) => (
                    <a key={p} href={`#${p}`} aria-current={p === page ? 'page' : undefined} className="tab" data-playing={p === sounding || undefined} aria-description={p === sounding ? t('playing') : undefined}>
                      <Labeled icon={<Icon name={p} />} text={t(`nav.${p}`)} />
                      {p === sounding && <PlayingMark />}
                    </a>
                  ))}
                </nav>
                {pickRandom && (
                  <button
                    type="button"
                    className="tab cursor-pointer"
                    aria-label={t('random')}
                    title={t('random')}
                    onClick={pickRandom}
                  >
                    <Icon name="random" />
                  </button>
                )}
                {FILTERED.includes(page) && (
                  <button
                    type="button"
                    className="tab cursor-pointer aria-expanded:bg-white/25"
                    aria-expanded={filters.open}
                    aria-controls="filters"
                    aria-label={t('filters')}
                    title={t('filters')}
                    onClick={filters.toggle}
                  >
                    <Icon name="filter" />
                  </button>
                )}
                <div className={menuExpanded ? 'contents' : 'ml-auto flex items-center gap-1'}>
                  <EditionMenu />
                  <ThemeToggle />
                  {(['offline', 'search', 'settings'] as const).map((p) => (
                    <a
                      key={p}
                      href={`#${p === page ? previous : p}`}
                      aria-current={p === page ? 'page' : undefined}
                      data-playing={p === sounding || undefined}
                      aria-description={p === sounding ? t('playing') : p === 'settings' && armed ? t('alarmActive') : undefined}
                      aria-label={t(p === 'offline' ? 'offlineListening' : `nav.${p}`)}
                      title={t(p === 'offline' ? 'offlineListening' : `nav.${p}`)}
                      className={`top-button shrink-0${p === 'offline' && !online ? ' is-offline' : ''}`}
                    >
                      <Icon name={p} size={22} />
                      {p === sounding && <PlayingMark />}
                      {p === 'offline' && saving && (
                        <sup className="record-mark" aria-hidden="true" />
                      )}
                      {p === 'settings' && armed && (
                        <sup className="alarm-mark" aria-hidden="true"><Icon name="alarm" size={11} /></sup>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            </MenuLine>
          </div>
        </header>
      </NarrowContext>
      <main ref={gestureArea} id="content" tabIndex={-1} className="swipe-area mx-auto w-full max-w-[110rem] p-4">
        <h2 className="sr-only">{t(`nav.${page}` as MessageKey)}</h2>
        <div key={page} className={slide} onAnimationEnd={() => setSlide('')}>
          <View key={(FILTERED as string[]).includes(page) ? `${page}:${edition}` : page} />
        </div>
      </main>
      <KeepScreen />
      <PlayerBar
        below={(track) => <NewsTicker track={track} />}
        tools={(track) => (isRecording(track.url) ? <SavedTranscript key={track.url} id={recordingId(track.url)} /> : <TranscriptPanel key={track.url} track={track} />)}
      />
    </div>
  )
}

export function App() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 300_000, retry: 1, networkMode: 'offlineFirst' } },
      }),
  )
  return (
    <QueryClientProvider client={client}>
      <Shell />
    </QueryClientProvider>
  )
}
