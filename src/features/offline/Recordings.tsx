import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Icon } from '../../shared/components/Icon'
import { Logo } from '../../shared/components/Logo'
import { Marquee } from '../../shared/components/Marquee'
import { NowBadge, usePlayingCard } from '../../shared/components/NowBadge'
import { PlayButton } from '../../shared/components/PlayButton'
import { formatTime, formatWhen } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { usePlayer } from '../../shared/player/store'
import { Export } from './Export'
import { Stats } from './Stats'
import { RecordingTimer } from '../../shared/recording/RecordingTimer'
import { recordingState, SavedTranscript } from '../../shared/recording/SavedTranscript'
import { isPlayable, recordingTrack, useRecordings, type Recording } from '../../shared/recording/store'

function onHash(changed: () => void) {
  window.addEventListener('hashchange', changed)
  return () => window.removeEventListener('hashchange', changed)
}

export function Recordings() {
  const t = useT()
  const items = useRecordings((s) => s.items)
  const minutes = usePrefs((s) => s.recordMinutes)
  // Reached from the vocabulary, the way to the statistics is pointed out.
  const pointed = useSyncExternalStore(onHash, () => window.location.hash === '#offline/stats')
  const section = useRef<HTMLElement>(null)
  const list = Object.values(items).sort((a, b) => b.at - a.at)
  const shown = list.length > 0
  useEffect(() => {
    if (pointed && shown) section.current?.scrollIntoView?.({ block: 'start' })
  }, [pointed, shown])
  if (!list.length) return null
  return (
    <section className="mb-4" ref={section}>
      <h3 className="mb-1 font-semibold">{t('savedTexts')} ({list.length})</h3>
      <p className="mb-2 text-sm opacity-70">
        {t('recordHelp').replace('{minutes}', String(minutes))} <a className="link" href="#settings">{t('transcription')}</a>
      </p>
      <ul className="cards">
        {list.map((r) => <RecordingCard key={r.id} recording={r} pointed={pointed} />)}
      </ul>
    </section>
  )
}

function RecordingCard({ recording: r, pointed }: { recording: Recording; pointed: boolean }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const track = recordingTrack(r)
  const playing = usePlayingCard(track.url)
  const [open, setOpen] = useState(false)
  const [taking, setTaking] = useState(false)
  const [counting, setCounting] = useState(false)
  const ready = isPlayable(r)
  const model = useRecordings((s) => s.model)
  return (
    <li className={`card relative${playing.className}`} aria-current={playing.current} data-recorded={ready || undefined}>
      {playing.on && <NowBadge />}
      <div className="flex items-center gap-3">
        <Logo src={track.logo} name={track.title} />
        <div className="min-w-0 flex-1">
          <h4 className="font-semibold"><Marquee text={track.title} /></h4>
          <p className="truncate text-sm opacity-70">{formatWhen(new Date(r.at).toISOString(), lang)}{r.capture !== 'on' && ` — ${formatTime(r.seconds)}`}</p>
          {r.capture === 'on' && <RecordingTimer recording={r} />}
          <p className="text-sm">{t(recordingState(r))}{!ready && ` — ${t('playableLater')}`}</p>
          {r.text === 'on' && model && <p className="text-sm">{t(model.download ? 'downloadingModel' : 'loadingModel')} {model.percent}%</p>}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {ready && <PlayButton label={`${t('playSaved')}: ${track.title}`} name={track.title} url={track.url} onClick={() => usePlayer.getState().play(track)} />}
        {r.capture === 'on' && (
          <button type="button" data-recording className="icon-action is-recording" aria-label={`${t('stopSaving')}: ${track.title}`} title={t('stopSaving')} onClick={() => useRecordings.getState().stop(r.id)}>
            <Icon name="stopSave" />
          </button>
        )}
        <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>{t('showText')}</button>
        {(r.written > 0 || r.text === 'done') && (
          <button type="button" className={`icon-action stats-button${pointed ? ' is-pointed' : ''}`} aria-expanded={counting} aria-label={`${t('wordStats')}: ${track.title}`} title={t('wordStats')} onClick={() => setCounting(!counting)}>
            <Icon name="stats" />
          </button>
        )}
        {r.capture !== 'on' && r.starts.length > 0 && (
          <button type="button" className="icon-action" aria-expanded={taking} aria-label={`${t('download')}: ${track.title}`} title={t('download')} onClick={() => setTaking(!taking)}>
            <Icon name="download" />
          </button>
        )}
        <button type="button" className="icon-action" aria-label={`${t('deleteRecording')}: ${track.title}`} title={t('deleteRecording')}
          onClick={() => {
            if (usePlayer.getState().track?.url === track.url) usePlayer.getState().stop()
            void useRecordings.getState().remove(r.id)
          }}>
          <Icon name="trash" />
        </button>
      </div>
      {taking && r.capture !== 'on' && <Export recording={r} />}
      {counting && <Stats recording={r} />}
      {open && <div className="mt-2"><SavedTranscript id={r.id} /></div>}
    </li>
  )
}
