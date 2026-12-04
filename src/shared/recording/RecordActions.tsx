import { Icon } from '../components/Icon'
import { formatTime } from '../format'
import { useT } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import type { Track } from '../types'
import { canRecord } from './capture'
import { spokenLanguage } from './language'
import { RecordingTimer } from './RecordingTimer'
import { isPlayable, recordingTrack, useRecordings } from './store'

/** Saving what a card plays together with its text, and playing what was saved. */
export function RecordActions({ track }: { track: Track }) {
  const t = useT()
  const items = useRecordings((s) => s.items)
  const failed = useRecordings((s) => !!s.failed[track.url])
  if (!canRecord(track)) return null
  const own = Object.values(items).filter((r) => r.track.url === track.url).sort((a, b) => b.at - a.at)
  const going = own.find((r) => r.capture === 'on')
  const ready = own.find(isPlayable)
  const begin = async () => {
    if (going) useRecordings.getState().stop(going.id)
    const language = await spokenLanguage(track)
    // The one being saved must have ended before another of the same address can begin.
    while (going && useRecordings.getState().items[going.id]?.capture === 'on') await new Promise((r) => setTimeout(r, 100))
    useRecordings.getState().start(track, language)
  }
  const text = t(failed ? 'saveFailed' : going ? 'saveAnother' : 'saveText')
  const stopText = going && `${t('stopSaving')}: ${track.title}`
  return (
    <>
      {ready && (
        <button type="button" data-recorded className="icon-action is-saved" aria-label={`${t('playSaved')}: ${track.title}`} title={`${t('playSaved')} (${formatTime(ready.seconds)})`}
          onClick={() => usePlayer.getState().play(recordingTrack(ready))}>
          <Icon name="savedText" />
        </button>
      )}
      {going && (
        <button type="button" data-recording className="icon-action is-recording" aria-label={stopText!} title={stopText!} onClick={() => useRecordings.getState().stop(going.id)}>
          <Icon name="stopSave" />
        </button>
      )}
      {going && <RecordingTimer key={going.id} recording={going} />}
      <button type="button" className={`icon-action${failed ? ' is-failed' : ''}`} aria-label={`${text}: ${track.title}`} title={text} onClick={() => void begin()}>
        <Icon name={failed ? 'failed' : 'record'} />
      </button>
    </>
  )
}
