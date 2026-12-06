import { useCallback, useEffect, useRef } from 'react'
import { Icon } from '../components/Icon'
import { formatTime } from '../format'
import { ProgressBar } from '../speech/ProgressBar'
import { usePrefs, useT } from '../i18n/prefs'
import { playerElement } from '../player/element'
import { usePlayer } from '../player/store'
import { useDialogue } from '../speech/useDialogue'
import { Spoken } from '../speech/Spoken'
import { useSpoken } from '../speech/useSpoken'
import { bringIntoView, fitInPlayer } from '../speech/fit'
import { currentLine } from '../speech/reveal'
import { saveText } from '../speech/save'
import { HideTranscript } from '../speech/HideTranscript'
import { StudyViewButton, useStudyClass } from '../speech/study-view'
import { SettingsToggle } from '../speech/SettingsToggle'
import { TextZoom, zoomStyle } from '../speech/TextZoom'
import type { Line } from '../speech/session'
import { pieceOfRecording } from '../vocabulary/clips'
import { VocabularyBar } from '../vocabulary/VocabularyBar'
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
  const place = useCallback(() => playerElement.current?.currentTime ?? null, [])
  const dialogue = useDialogue(lines)
  const hidden = usePrefs((s) => s.transcriptHidden)
  const spokenAt = useSpoken(lines, here === null ? null : place)
  const current = spokenAt ? spokenAt[0] : here === null ? -1 : currentLine(lines, here)
  useEffect(() => {
    void useRecordings.getState().load(id)
  }, [id])
  useEffect(() => {
    const box = list.current
    const line = box?.children[current] as HTMLElement | undefined
    if (!follow || !box || !line) return
    fitInPlayer(box)
    box.scrollTo?.({ top: line.offsetTop - (box.clientHeight - line.offsetHeight) / 2 })
    // The player itself may have been scrolled away from the list.
    bringIntoView(line)
  }, [follow, current, zoom, settings])
  const study = useStudyClass()
  if (!recording) return null
  return (
    <div className={`transcript-card w-full${!settings && lines.length > 0 ? ' transcript-bare' : ''}${study ? ' transcript-study' : ''}`} {...(study && { role: 'dialog', 'aria-modal': true, 'aria-label': t('studyViewLabel') })}>
      <div className="transcript-controls">
        <div className="transcript-head">
          {recording.capture === 'on' && !lines.length && <button className="btn stop-button" onClick={() => useRecordings.getState().stop(id)}><Icon name="stopSave" size={18} />{t('stopSaving')}</button>}
          {(recording.text === 'paused' || recording.text === 'failed') && <button className="btn-primary" onClick={() => useRecordings.getState().resume(id)}>{t('finishText')}</button>}
          {recording.capture === 'on' && <RecordingTimer recording={recording} />}
          {lines.length > 0 && <SettingsToggle />}
        </div>
        {(settings || !lines.length) && (
          <div className="transcript-settings">
            <label className="setting">
              <span>{t('followLast')}</span>
              <input type="checkbox" className="switch" checked={follow} onChange={(e) => usePrefs.setState({ followTranscript: e.target.checked })} />
            </label>
            {lines.length > 0 && <TextZoom />}
            {lines.length > 0 && <button className="btn export-button" onClick={() => saveText(recording.track.title, lines)}><Icon name="download" size={18} />{t('export')}</button>}
          </div>
        )}
        <p role="status" className="model-line">{t(recordingState(recording))}{recording.capture !== 'on' && ` — ${formatTime(recording.seconds)}`}</p>
        {recording.text === 'on' && model && <ProgressBar value={model.percent / 100} label={t(model.download ? 'downloadingModel' : 'loadingModel')} />}
      </div>
      {lines.length > 0 && (
        <VocabularyBar list={list} lines={lines} language={recording.language} track={recording.track} take={pieceOfRecording(recording)}>
          {recording.capture === 'on' && <button className="btn stop-button" onClick={() => useRecordings.getState().stop(id)}><Icon name="stopSave" size={18} />{t('stopSaving')}</button>}
          <HideTranscript />
          <StudyViewButton />
        </VocabularyBar>
      )}
      {lines.length > 0 && !hidden && (
        <ol ref={list} className="transcript" style={zoomStyle(zoom)}>
          {lines.map((l, i) => (
            <li key={`${l.start}-${i}`} aria-current={i === current ? 'true' : undefined} className="flex gap-2">
              <button className="link shrink-0 self-start whitespace-nowrap" onClick={() => {
                // Going to a moment means reading on from there.
                usePrefs.setState({ followTranscript: false })
                usePlayer.getState().play(recordingTrack(recording), Math.floor(l.start))
              }}>{formatTime(l.start)}</button>
              <Spoken {...(dialogue && { before: dialogue.before[i], order: dialogue.order })} line={l} lang={recording.language} word={spokenAt?.[0] === i ? spokenAt[1] : -1} ahead={!!spokenAt && i > spokenAt[0]} />
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
