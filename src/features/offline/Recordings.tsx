import { useState } from 'react'
import { Icon } from '../../shared/components/Icon'
import { Logo } from '../../shared/components/Logo'
import { Marquee } from '../../shared/components/Marquee'
import { NowBadge, usePlayingCard } from '../../shared/components/NowBadge'
import { PlayButton } from '../../shared/components/PlayButton'
import { formatTime, formatWhen } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { usePlayer } from '../../shared/player/store'
import { Export } from './Export'
import { RecordingTimer } from '../../shared/recording/RecordingTimer'
import { recordingState, SavedTranscript } from '../../shared/recording/SavedTranscript'
import { isPlayable, recordingTrack, useRecordings, type Recording } from '../../shared/recording/store'

export function Recordings() {
  const t = useT()
  const items = useRecordings((s) => s.items)
  const minutes = usePrefs((s) => s.recordMinutes)
  const list = Object.values(items).sort((a, b) => b.at - a.at)
  if (!list.length) return null
  return (
    <section className="mb-4">
      <h3 className="mb-1 font-semibold">{t('savedTexts')} ({list.length})</h3>
      <p className="mb-2 text-sm opacity-70">
        {t('recordHelp').replace('{minutes}', String(minutes))} <a className="link" href="#settings">{t('transcription')}</a>
      </p>
      <ul className="cards">
        {list.map((r) => <RecordingCard key={r.id} recording={r} />)}
      </ul>
    </section>
  )
}

function RecordingCard({ recording: r }: { recording: Recording }) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const track = recordingTrack(r)
  const playing = usePlayingCard(track.url)
  const [open, setOpen] = useState(false)
  const [taking, setTaking] = useState(false)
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
      {open && <div className="mt-2"><SavedTranscript id={r.id} /></div>}
    </li>
  )
}
