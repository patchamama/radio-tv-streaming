import { sharedTrack } from '../share/link'
import { ShareButton } from '../share/ShareButton'
import { useEffect, useState, type ReactNode } from 'react'
import { Icon } from '../components/Icon'
import { LiveNow } from '../components/LiveNow'
import { SearchOnAir } from '../components/SearchOnAir'
import { Logo } from '../components/Logo'
import { Marquee } from '../components/Marquee'
import { Labeled } from '../components/Labeled'
import { usePrefs, useT } from '../i18n/prefs'
import { BookmarkForm } from '../library/BookmarkForm'
import { FavoriteButton } from '../library/FavoriteButton'
import { isNight } from '../alarm/night'
import { FramedPlayer } from './FramedPlayer'
import { isFramed } from './framed'
import { DownloadButton } from '../offline/DownloadButton'
import { isRecording } from '../recording/files'
import type { Track } from '../types'
import { isSpotifyUri } from '../spotify-play'
import { PLAYER_CLASS } from './layout'
import { MediaPlayer } from './MediaPlayer'
import { PlayToggle } from './PlayToggle'
import { PanelSize } from './PanelSize'
import { ResizeLine } from './ResizeLine'
import { useRoom } from './room'
import { useCardSlot, useDock } from './slot'
import { SpotifyPlayer } from './SpotifyPlayer'
import { usePlayer } from './store'
import { ToolbarSlot } from './toolbar'

const INLINE = 'panel-inline absolute z-[5] overflow-hidden rounded-xl border'

export function PlayerBar({ tools, below }: { tools?: (track: Track) => ReactNode; below?: (track: Track) => ReactNode }) {
  const t = useT()
  const { track, rate, setRate, stop, autoplay } = usePlayer()
  const [expanded, setExpanded] = useState(false)
  const [slotButton, setSlotButton] = useState<HTMLSpanElement | null>(null)
  const night = isNight(track?.url)
  const framed = isFramed(track)
  const slot = useCardSlot()
  const section = useDock(slot)
  useRoom(section)
  const position = usePrefs((s) => s.playerPosition)
  const panel = usePrefs((s) => s.playerPanel)
  const sizes = usePrefs((s) => s.playerSizes)
  const video = (!!track?.video || framed) && !!track && !isSpotifyUri(track.url)
  // The panel and the room the page leaves for it read the same two variables.
  // Above or below the page a picture asks for more height than sound; at a side nothing changes.
  useEffect(() => {
    const root = document.documentElement.style
    for (const [name, value, forVideo] of [['--player-w', sizes.w, ''], ['--player-h', sizes.h, 'min(45vh, calc(35vw + 1rem))']] as const) {
      if (value) root.setProperty(name, `${value}px`)
      else if (video && forVideo) root.setProperty(name, forVideo)
      else root.removeProperty(name)
    }
  }, [sizes, video])

  if (!track) return null
  const spotify = isSpotifyUri(track.url)
  const side = position === 'left' || position === 'right'
  const sized = side ? '' : sizes.h ? 'panel-sized' : ''
  return (
    <section
      ref={section}
      aria-label={t('player')}
      className={`flex flex-col border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900 panel-${panel} ${slot ? INLINE : `safe-bottom fixed inset-x-0 bottom-0 z-10 max-h-[60vh] border-t ${panel === 'normal' ? `${PLAYER_CLASS[position]} ${side ? 'panel-side' : 'panel-flat'} ${sized} ${video ? 'panel-video' : ''}` : ''}`}`}
    >
      {panel === 'normal' && !slot && <ResizeLine position={position} />}
      <div className="panel-body min-h-0 flex-1 overflow-y-auto p-3">
      <div className="mx-auto max-w-6xl">
        <PanelSize inCard={!!slot} />
      </div>
      <div className={`panel-row mx-auto flex max-w-6xl flex-wrap items-center gap-3 ${side ? 'md:content-start' : ''}`}>
        {track.logo && !slot && <Logo src={track.logo} name={track.title} />}
        {/* On its card the title is already there. */}
        {/* On tablets and desktops the title takes the whole row, and the sound controls go one level below, so what is on air has room. */}
        <div className={slot ? 'sr-only' : `panel-keep min-w-0 flex-1${panel === 'normal' ? (track.logo ? ' md:basis-[calc(100%-5rem)]' : ' md:basis-full') : ''}`}>
          <p className="font-semibold"><Marquee text={track.title} /></p>
          {track.live && <LiveNow guide={track.nowPlaying} stream={track.video || framed || spotify ? undefined : track.url} />}
          <p className="truncate text-sm opacity-70">{[!track.live && track.subtitle, !autoplay && t('resume')].filter(Boolean).join(' — ')}</p>
        </div>
        {panel === 'min' && !framed && <PlayToggle className="panel-keep" />}
        <div className="panel-media contents">{framed ? <FramedPlayer track={track} /> : spotify ? <SpotifyPlayer key={track.url} track={track} /> : <MediaPlayer track={track} />}</div>
        {!night && <FavoriteButton track={track} />}
        {!night && <button className="btn" aria-expanded={expanded} aria-controls="player-options" onClick={() => setExpanded(!expanded)}>
          <Labeled icon={<span className={`inline-block ${expanded ? 'rotate-180' : ''}`}><Icon name="more" /></span>} text={t('options')} />
        </button>}
        <button className="panel-keep btn" onClick={stop}>{t('close')}</button>
        {below?.(track)}
        {!night && (
          <>
        {/* The buttons of what is playing are always at hand; only the choices below fold away. */}
        <div className="toolbar">
          {!framed && panel !== 'min' && <PlayToggle className="player-play" />}
          {!spotify && !framed && <DownloadButton key={`keep:${track.url}`} track={track} />}
          {!isRecording(track.url) && <ShareButton key={`share:${track.url}`} item={sharedTrack(track)} />}
          <span ref={setSlotButton} className="contents" />
          {/* With the other buttons of what plays: where the station says what is on air, it is searched on Spotify and YouTube. */}
          {track.live && !framed && <SearchOnAir guide={track.nowPlaying} stream={track.video || spotify ? undefined : track.url} />}
        </div>
        {/* Hidden rather than unmounted, so a running transcription survives folding. */}
        <div id="player-options" className={`player-options w-full flex-wrap items-center gap-3 ${expanded ? 'flex' : 'hidden'}`}>
          {!track.live && !framed && (
            <div className="player-extras flex w-full flex-wrap items-center gap-2">
              {!spotify && (
                <label className="text-sm">
                  {t('speed')}{' '}
                  <select className="field" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
                    {[0.75, 0.9, 1, 1.25, 1.5, 2].map((r) => (
                      <option key={r} value={r}>{r}×</option>
                    ))}
                  </select>
                </label>
              )}
              <BookmarkForm key={track.id} track={track} />
            </div>
          )}
          {!spotify && (
            <ToolbarSlot value={{ element: slotButton, open: () => setExpanded(true) }}>{tools?.(track)}</ToolbarSlot>
          )}
        </div>
          </>
        )}
      </div>
      </div>
    </section>
  )
}
