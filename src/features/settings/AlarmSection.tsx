import { useAlarm } from '../../shared/alarm/store'
import { sourceTrack } from '../../shared/catalog/source-track'
import { useCatalog } from '../../shared/catalog/useCatalog'
import { formatWhen } from '../../shared/format'
import { usePrefs, useT } from '../../shared/i18n/prefs'

export function AlarmSection() {
  const t = useT()
  const lang = usePrefs((s) => s.lang)
  const edition = usePrefs((s) => s.edition)
  const { enabled, time, station, next, awake, program } = useAlarm()
  const radios = (useCatalog().data ?? []).filter((s) => s.kind === 'radio')
  // The stations of the language being used come first.
  radios.sort((a, b) => Number(b.edition === edition) - Number(a.edition === edition) || a.name.localeCompare(b.name))
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <input type="time" className="field" aria-label={t('alarmTime')} value={time} onChange={(e) => program({ time: e.target.value })} />
        <select className="field" aria-label={t('alarmStation')} value={station?.id ?? ''} onChange={(e) => {
          const chosen = radios.find((s) => s.id === e.target.value)
          program({ station: chosen ? sourceTrack(chosen) : null })
        }}>
          <option value="">{t('chooseStation')}</option>
          {station && !radios.some((s) => s.id === station.id) && <option value={station.id}>{station.title}</option>}
          {radios.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.category === 'music' ? t('cat.music') : s.edition})</option>)}
        </select>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={enabled} disabled={!station || !time} onChange={(e) => program({ enabled: e.target.checked })} />
          {t('alarmOn')}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={awake} onChange={(e) => useAlarm.setState({ awake: e.target.checked })} />
          {t('keepAwake')}
        </label>
      </div>
      {enabled && next !== null && <p role="status" className="mt-2 text-sm font-semibold">{t('nextAlarm')}: {formatWhen(new Date(next).toISOString(), lang)}</p>}
      <p className="mt-1 text-sm opacity-70">{t('alarmHelp')}</p>
    </>
  )
}
