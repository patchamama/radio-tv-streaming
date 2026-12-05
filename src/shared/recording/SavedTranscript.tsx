import { useEffect, useRef } from 'react'
import { formatTime } from '../format'
import { usePrefs, useT } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { fitInPlayer } from '../speech/fit'
import { currentLine } from '../speech/reveal'
import { saveText } from '../speech/save'
import { SettingsToggle } from '../speech/SettingsToggle'
import { TextZoom, zoomStyle } from '../speech/TextZoom'
import type { Line } from '../speech/session'
import { RecordingTimer } from './RecordingTimer'
import { recordingTrack, useRecordings, type Recording } from './store'

const NONE: Line[] = []

export function recordingState(r: Recording) {
  if (r.capture === 'on') return 'savingNow' as const
  return r.text === 'done' ? ('textReady' as const) : r.text === 'on' ? ('writingText' as const) : r.text === 'failed' ? ('textFailed' as const) : ('textPaused' as const)
}

/** The text of a saved recording, in step with what is heard of it. */
export function SavedTranscript({ id }: { id: string }) {
  const t = useT()
  const recording = useRecordings((s) => s.items[id])
  const lines = useRecordings((s) => s.lines[id]) ?? NONE
  const here = usePlayer((s) => (s.track?.id === id ? s.time : null))
  const model = useRecordings((s) => s.model)
  const follow = usePrefs((s) => s.followTranscript)
  const list = useRef<HTMLOListElement>(null)
  const zoom = usePrefs((s) => s.textZoom)
  const settings = usePrefs((s) => s.transcriptSettings)
  const current = here === null ? -1 : currentLine(lines, here)
  useEffect(() => {
    void useRecordings.getState().load(id)
  }, [id])
  useEffect(() => {
    const box = list.current
    const line = box?.children[current] as HTMLElement | undefined
    if (!follow || !box || !line) return
    fitInPlayer(box)
    box.scrollTo?.({ top: line.offsetTop - (box.clientHeight - line.offsetHeight) / 2 })
  }, [follow, current, zoom, settings])
  if (!recording) return null
  return (
    <div className={`w-full${!settings && lines.length > 0 ? ' transcript-bare' : ''}`}>
      <div className="transcript-controls flex flex-wrap items-center gap-2">
        {recording.capture === 'on' && <button className="btn" onClick={() => useRecordings.getState().stop(id)}>{t('stopSaving')}</button>}
        {(recording.text === 'paused' || recording.text === 'failed') && <button className="btn" onClick={() => useRecordings.getState().resume(id)}>{t('finishText')}</button>}
        {settings && lines.length > 0 && <button className="btn" onClick={() => saveText(recording.track.title, lines)}>{t('export')}</button>}
        {lines.length > 0 && <SettingsToggle />}
        {(settings || !lines.length) && <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={follow} onChange={(e) => usePrefs.setState({ followTranscript: e.target.checked })} />
          {t('followLast')}
        </label>}
        {settings && lines.length > 0 && <TextZoom />}
        {recording.capture === 'on' && <RecordingTimer recording={recording} />}
        <p role="status" className="text-sm opacity-70">{t(recordingState(recording))}{recording.capture !== 'on' && ` — ${formatTime(recording.seconds)}`}</p>
        {recording.text === 'on' && model && <p className="text-sm opacity-70">{t(model.download ? 'downloadingModel' : 'loadingModel')} {model.percent}%</p>}
      </div>
      {lines.length > 0 && (
        <ol ref={list} className="transcript" style={zoomStyle(zoom)}>
          {lines.map((l, i) => (
            <li key={`${l.start}-${i}`} aria-current={i === current ? 'true' : undefined} className="flex gap-2">
              <button className="link shrink-0 self-start whitespace-nowrap" onClick={() => usePlayer.getState().play(recordingTrack(recording), Math.floor(l.start))}>{formatTime(l.start)}</button>
              <span lang={recording.language}>{l.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
