import { isNight, nightTrack } from '../../shared/alarm/night'
import { soonest, useAlarm, type Alarm } from '../../shared/alarm/store'
import { usePlayer } from '../../shared/player/store'
import { useTimeLeft } from '../../shared/alarm/time-left'
import { sourceTrack } from '../../shared/catalog/source-track'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { Icon } from '../../shared/components/Icon'
import { formatWhen } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { songTrack, useMusic } from '../../shared/music/store'
import type { Track } from '../../shared/types'

export function AlarmSection() {
  const t = useT()
  const { alarms, awake, add } = useAlarm()
  const edition = usePrefs((s) => s.edition)
  const radios = (useCatalog().data ?? []).filter((s) => s.kind === 'radio')
  // The stations of the language being used come first.
  radios.sort((a, b) => Number(b.edition === edition) - Number(a.edition === edition) || a.name.localeCompare(b.name))
  const stations = radios.map((s) => ({ track: sourceTrack(s), text: `${s.name} (${s.category === 'music' ? t('cat.music') : s.edition})` }))
  const songs = useMusic((s) => s.songs).map(songTrack)
  return (
    <>
      <ul className="mb-3 space-y-3">
        {alarms.map((alarm, i) => (
          <AlarmRow key={alarm.id} alarm={alarm} number={i + 1} stations={stations} songs={songs} />
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary" onClick={add}>{t('addAlarm')}</button>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={awake} onChange={(e) => useAlarm.setState({ awake: e.target.checked })} />
          {t('keepAwake')}
        </label>
      </div>
      <p className="mt-1 text-sm opacity-70">{t('alarmHelp')}</p>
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
  const on = usePlayer((s) => isNight(s.track?.url))
  const start = () => {
    const at = new Date(first!).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })
    usePlayer.getState().play(nightTrack(`${t('nightMode')} — ${at}`), 0)
  }
  return (
    <div className="mt-4">
      <button type="button" className={on ? 'btn' : 'btn-primary'} disabled={!on && first === null} onClick={() => (on ? usePlayer.getState().stop() : start())}>
        {t(on ? 'endNight' : 'startNight')}
      </button>
      {on && first !== null && <p role="status" className="mt-1 text-sm font-semibold">{t('nightOn')}{left(first)}</p>}
      <p className="mt-1 text-sm opacity-70">{t('nightHelp')}</p>
    </div>
  )
}

interface RowProps {
  alarm: Alarm
  number: number
  stations: { track: Track; text: string }[]
  songs: Track[]
}

function AlarmRow({ alarm, number, stations, songs }: RowProps) {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const left = useTimeLeft()
  const { change, remove } = useAlarm()
  const { id, time, track, enabled, repeat, next } = alarm
  const choices = [...stations.map((s) => s.track), ...songs]
  // Something chosen earlier stays selected even if it left the lists.
  const gone = track && !choices.some((c) => c.id === track.id)
  return (
    <li>
      <div role="group" aria-label={`${t('alarm')} ${number}`} className="card flex flex-wrap items-center gap-3">
        <input type="time" className="field" aria-label={t('alarmTime')} value={time} onChange={(e) => change(id, { time: e.target.value })} />
        <select className="field min-w-0 max-w-full" aria-label={t('alarmSound')} value={track?.id ?? ''} onChange={(e) => change(id, { track: choices.find((c) => c.id === e.target.value) ?? null })}>
          <option value="">{t('chooseSound')}</option>
          {gone && <option value={track.id}>{track.title}</option>}
          {songs.length > 0 && (
            <optgroup label={t('myMusic')}>
              {songs.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </optgroup>
          )}
          <optgroup label={t('nav.radio')}>
            {stations.map((s) => <option key={s.track.id} value={s.track.id}>{s.text}</option>)}
          </optgroup>
        </select>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={enabled} disabled={!track || !time} onChange={(e) => change(id, { enabled: e.target.checked })} />
          {t('alarmOn')}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={repeat} onChange={(e) => change(id, { repeat: e.target.checked })} />
          {t('alarmRepeat')}
        </label>
        <button type="button" className="icon-action" aria-label={t('deleteAlarm')} title={t('deleteAlarm')} onClick={() => remove(id)}>
          <Icon name="trash" />
        </button>
        {enabled && next !== null && <p role="status" className="w-full text-sm font-semibold">{t('nextAlarm')}: {formatWhen(new Date(next).toISOString(), lang)}{left(next)}</p>}
      </div>
    </li>
  )
}
