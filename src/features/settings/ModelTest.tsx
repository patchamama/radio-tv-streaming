import { useEffect, useRef, useState } from 'react'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { MODELS, type ModelId } from '../../shared/models'
import { Patience } from '../../shared/components/Patience'
import { ProgressBar } from '../../shared/speech/ProgressBar'
import { measure, recommended, takeSample, verdict, type Result } from './model-test'

const IDS = Object.keys(MODELS) as ModelId[]

/** Tries the models on this device, so one is chosen by what it really does here. */
export function ModelTest() {
  const t = useT()
  const model = usePrefs((s) => s.model)
  const [results, setResults] = useState<Partial<Record<ModelId, Result>>>({})
  const [busy, setBusy] = useState<ModelId | null>(null)
  const [percent, setPercent] = useState(0)
  const [failed, setFailed] = useState<ModelId | null>(null)
  const sample = useRef<Float32Array>(null)
  const abort = useRef<AbortController>(null)
  useEffect(() => () => abort.current?.abort(), [])

  const test = async (id: ModelId) => {
    const over = (abort.current = new AbortController())
    setBusy(id)
    setFailed(null)
    setPercent(0)
    try {
      sample.current ??= await takeSample(over.signal)
      const result = await measure(MODELS[id].repo, sample.current, setPercent)
      if (!over.signal.aborted) setResults((all) => ({ ...all, [id]: result }))
    } catch (error) {
      console.warn('Model test failed:', error)
      if (!over.signal.aborted) setFailed(id)
    }
    setBusy(null)
  }
  const best = recommended(results, IDS)

  return (
    <section className="flex w-full flex-col gap-2 text-sm" aria-label={t('testModels')}>
      <h4 className="font-semibold">{t('testModels')}</h4>
      <p className="opacity-70">{t('testNote')}</p>
      <ul className="transcript-settings">
        {IDS.map((id) => {
          const { label, mb } = MODELS[id]
          const result = results[id]
          return (
            <li key={id} aria-label={label} className="flex flex-col gap-1">
              <div className="setting">
                <span>
                  <strong>{label}</strong> <span className="opacity-70">{mb[0]}–{mb[1]} MB</span>
                </span>
                <button type="button" className="btn" aria-label={`${t('test')} ${label}`} disabled={!!busy} onClick={() => void test(id)}>{t('test')}</button>
              </div>
              {busy === id && <ProgressBar value={percent / 100} label={t('testing')} />}
              {busy === id && <p role="status">{t('testing')}</p>}
              {busy === id && <Patience label={`${t('testing')} ${label}`} />}
              {failed === id && <p role="alert">{t('testFailed')}</p>}
              {result && (
                <>
                  <p className="font-medium">
                    {t('testSpeed').replace('{times}', String(Math.round(result.speed * 10) / 10))} ({result.device === 'webgpu' ? 'GPU' : 'CPU'}). {t(verdict(result.speed))}
                  </p>
                  <p lang="de" className="opacity-80">{result.text}</p>
                  <button type="button" className="btn-primary self-start" aria-label={`${t('use')} ${label}`} disabled={model === id} onClick={() => usePrefs.getState().setModel(id)}>
                    {t(model === id ? 'inUse' : 'use')}
                  </button>
                </>
              )}
            </li>
          )
        })}
      </ul>
      {best && <p role="status" className="hint">{t('testRecommended').replace('{model}', MODELS[best].label)}</p>}
    </section>
  )
}
