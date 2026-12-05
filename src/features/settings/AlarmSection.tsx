import { tellsCharging, useBattery } from '../../shared/alarm/charging'
import { isNight, nightTrack } from '../../shared/alarm/night'
import { askNotices } from '../../shared/alarm/notice'
import { soonest, useAlarm, type Alarm } from '../../shared/alarm/store'
import { usePlayer } from '../../shared/player/store'
import { useTimeLeft } from '../../shared/alarm/time-left'
import { sourceTrack } from '../../shared/catalog/source-track'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { Icon } from '../../shared/components/Icon'
import { formatWhen } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { songTrack, useMusic } from '../../shared/music/store'
import { canRecord } from '../../shared/recording/capture'
import { isBusy, lengthText, RECORD_MINUTES, useRecordings } from '../../shared/recording/store'
import type { Track } from '../../shared/types'

export function AlarmSection() {
  const t = useT()
  const { alarms, awake, add } = useAlarm()
  const edition = usePrefs((s) => s.edition)
  const recordMinutes = usePrefs((s) => s.recordMinutes)
  const catalog = useCatalog().data ?? []
  const choices = (kind: 'radio' | 'tv') =>
    catalog
      .filter((s) => s.kind === kind && !s.noSignal)
      // The ones of the language being used come first.
      .sort((a, b) => Number(b.edition === edition) - Number(a.edition === edition) || a.name.localeCompare(b.name))
      .map((s) => ({ track: sourceTrack(s), text: `${s.name} (${s.category === 'music' ? t('cat.music') : s.edition})` }))
  const stations = choices('radio')
  const recordable = (list: Choice[]) => list.filter((c) => canRecord(c.track))
  const rings = alarms.filter((a) => !a.minutes)
  const recordings = alarms.filter((a) => a.minutes)
  const songs = useMusic((s) => s.songs).map(songTrack)
  return (
    <>
      <ul className="mb-3 space-y-3">
        {rings.map((alarm, i) => (
          <AlarmRow key={alarm.id} alarm={alarm} number={i + 1} stations={stations} songs={songs} />
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary" onClick={() => add()}>{t('addAlarm')}</button>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={awake} onChange={(e) => useAlarm.setState({ awake: e.target.checked })} />
          {t('keepAwake')}
        </label>
      </div>
      <p className="mt-1 text-sm opacity-70">{t('alarmHelp')}</p>
      <h4 className="mb-2 mt-5 font-semibold">{t('scheduledRecordings')}</h4>
      <ul className="mb-3 space-y-3">
        {recordings.map((alarm, i) => (
          <AlarmRow key={alarm.id} alarm={alarm} number={i + 1} stations={recordable(stations)} channels={recordable(choices('tv'))} songs={[]} />
        ))}
      </ul>
      <button type="button" className="btn-primary" onClick={() => add(recordMinutes)}>{t('addRecording')}</button>
      <p className="mt-1 text-sm opacity-70">{t('recordingsHelp')}</p>
      <NightMode />
    </>
  )
}

/** Silence played until the hour: what lets the alarm sound with the phone locked. */
function NightMode() {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const left = useTimeLeft()
  const first = useAlarm((s) => soonest(s.alarms))
  const busy = useRecordings(isBusy)
  const autoCharging = useAlarm((s) => s.autoCharging)
  const saveBattery = useAlarm((s) => s.saveBattery)
  const battery = useBattery()
  const on = usePlayer((s) => isNight(s.track?.url))
  const start = () => {
    const at = first === null ? '' : ` — ${new Date(first).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}`
    usePlayer.getState().play(nightTrack(`${t('nightMode')}${at}`), 0)
    askNotices()
  }
  return (
    <div className="mt-4">
      <button type="button" className={on ? 'btn' : 'btn-primary'} disabled={!on && first === null && !busy} onClick={() => (on ? usePlayer.getState().stop() : start())}>
        {t(on ? 'endNight' : 'startNight')}
      </button>
      {on && first !== null && <p role="status" className="mt-1 text-sm font-semibold">{t('nightOn')}{left(first)}</p>}
      <p className="mt-1 text-sm opacity-70">{t('nightHelp')}</p>
      <label className="mt-2 flex items-center gap-2">
        <input type="checkbox" checked={autoCharging} onChange={(e) => useAlarm.setState({ autoCharging: e.target.checked })} />
        {t('nightPlugged')}
      </label>
      <p className="mt-1 text-sm opacity-70">{t(tellsCharging() ? 'nightPluggedNote' : 'nightPluggedUnknown')}</p>
      {tellsCharging() && (
        <>
          <label className="mt-2 flex items-center gap-2">
            <input type="checkbox" checked={saveBattery} onChange={(e) => useAlarm.setState({ saveBattery: e.target.checked })} />
            {t('nightSaveBattery')}
          </label>
          {battery && <p className="mt-1 text-sm font-semibold">{t(battery.charging ? 'batteryCharging' : 'battery').replace('{percent}', String(Math.round(battery.level * 100)))}</p>}
        </>
      )}
    </div>
  )
}

interface Choice {
  track: Track
  text: string
}

interface RowProps {
  alarm: Alarm
  number: number
  stations: Choice[]
  channels?: Choice[]
  songs: Track[]
}

function AlarmRow({ alarm, number, stations, channels = [], songs }: RowProps) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const left = useTimeLeft()
  const { change, remove } = useAlarm()
  const { id, time, track, enabled, repeat, next, minutes } = alarm
  const failed = useRecordings((s) => !!track && !!s.failed[track.url])
  const choices = [...stations.map((s) => s.track), ...channels.map((c) => c.track), ...songs]
  const name = t(minutes ? 'scheduledRecording' : 'alarm')
  // Something chosen earlier stays selected even if it left the lists.
  const gone = track && !choices.some((c) => c.id === track.id)
  return (
    <li>
      <div role="group" aria-label={`${name} ${number}`} className="card flex flex-wrap items-center gap-3">
        <input type="time" className="field" aria-label={t('alarmTime')} value={time} onChange={(e) => change(id, { time: e.target.value })} />
        <select className="field min-w-0 max-w-full" aria-label={t(minutes ? 'whatToRecord' : 'alarmSound')} value={track?.id ?? ''} onChange={(e) => change(id, { track: choices.find((c) => c.id === e.target.value) ?? null })}>
          <option value="">{t(minutes ? 'whatToRecord' : 'chooseSound')}</option>
          {gone && <option value={track.id}>{track.title}</option>}
          {songs.length > 0 && (
            <optgroup label={t('myMusic')}>
              {songs.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </optgroup>
          )}
          <optgroup label={t('nav.radio')}>
            {stations.map((s) => <option key={s.track.id} value={s.track.id}>{s.text}</option>)}
          </optgroup>
          {channels.length > 0 && (
            <optgroup label={t('nav.tv')}>
              {channels.map((c) => <option key={c.track.id} value={c.track.id}>{c.text}</option>)}
            </optgroup>
          )}
        </select>
        {minutes && (
          <select className="field" aria-label={t('howLong')} value={minutes} onChange={(e) => change(id, { minutes: Number(e.target.value) })}>
            {[...new Set([...RECORD_MINUTES, minutes])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{lengthText(m)}</option>)}
          </select>
        )}
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={enabled} disabled={!track || !time} onChange={(e) => change(id, { enabled: e.target.checked })} />
          {t(minutes ? 'scheduled' : 'alarmOn')}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={repeat} onChange={(e) => change(id, { repeat: e.target.checked })} />
          {t('alarmRepeat')}
        </label>
        <button type="button" className="icon-action" aria-label={t(minutes ? 'deleteScheduled' : 'deleteAlarm')} title={t(minutes ? 'deleteScheduled' : 'deleteAlarm')} onClick={() => remove(id)}>
          <Icon name="trash" />
        </button>
        {enabled && next !== null && <p role="status" className="w-full text-sm font-semibold">{t(minutes ? 'nextRecording' : 'nextAlarm')}: {formatWhen(new Date(next).toISOString(), lang)}{left(next)}</p>}
        {minutes && failed && <p role="status" className="w-full text-sm font-semibold">{t('saveFailed')}</p>}
      </div>
    </li>
  )
}
