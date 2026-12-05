import { usePrefs, useT } from '../../shared/i18n/prefs'
import { MODELS, type ModelId } from '../../shared/models'
import { lengthText, RECORD_MINUTES } from '../../shared/recording/store'
import { GPU_TRIAL } from '../../shared/speech/engine'
import { ModelTest } from './ModelTest'

export function TranscriptionSection() {
  const t = useT()
  const { model, setModel, gpu, recordMinutes, waitArt, keepScreen, speakers } = usePrefs()
  return (
    <div className="flex flex-col items-start gap-3">
      <label className="flex flex-col gap-1 text-sm">
        {t('model')}
        <select className="field" aria-label={t('model')} value={model} onChange={(e) => setModel(e.target.value as ModelId)}>
          {Object.entries(MODELS).map(([id, m]) => (
            <option key={id} value={id}>{m.label} — {m.mb[0]} MB (CPU) / {m.mb[1]} MB (GPU)</option>
          ))}
        </select>
        <span className="opacity-70">{t('modelNote')}</span>
        <span className="opacity-70">{t('adaptNote')}</span>
      </label>
      <ModelTest />
      <label className="flex flex-col gap-1 text-sm">
        {t('recordLongest')}
        <select className="field self-start" aria-label={t('recordLongest')} value={recordMinutes} onChange={(e) => usePrefs.setState({ recordMinutes: Number(e.target.value) })}>
          {RECORD_MINUTES.map((minutes) => (
            <option key={minutes} value={minutes}>{lengthText(minutes)}</option>
          ))}
        </select>
        <span className="opacity-70">{t('recordLongestNote')}</span>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={gpu} onChange={(e) => {
          // Switching it on again gives a device another chance.
          localStorage.removeItem(GPU_TRIAL)
          usePrefs.setState({ gpu: e.target.checked })
        }} />
        {t('useGpu')}
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={speakers} onChange={(e) => usePrefs.setState({ speakers: e.target.checked })} />
        {t('tellSpeakers')}
      </label>
      <p className="text-sm opacity-70">{t('tellSpeakersNote')}</p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={waitArt} onChange={(e) => usePrefs.setState({ waitArt: e.target.checked })} />
        {t('waitArt')}
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={keepScreen} onChange={(e) => usePrefs.setState({ keepScreen: e.target.checked })} />
        {t('keepScreen')}
      </label>
      <p className="text-sm opacity-70">{t('keepScreenNote')}</p>
    </div>
  )
}
