import { useEffect, useRef, useState } from 'react'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { MODELS, type ModelId } from '../../shared/models'
import { Patience } from '../../shared/components/Patience'
import { ProgressBar } from '../../shared/speech/ProgressBar'
import { measure, recommended, takeSample, verdict, type Result } from './model-test'
import { choose, qualities } from './quality'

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

  /** Which of all the models an automatic test is at; null when none runs. */
  const [round, setRound] = useState<number | null>(null)
  const [chosen, setChosen] = useState<ModelId | null>(null)

  const test = async (id: ModelId) => {
    const over = (abort.current = new AbortController())
    setBusy(id)
    setFailed(null)
    setPercent(0)
    try {
      sample.current ??= await takeSample(over.signal)
      const result = await measure(MODELS[id].repo, sample.current, setPercent)
      if (!over.signal.aborted) setResults((all) => ({ ...all, [id]: result }))
      setBusy(null)
      return over.signal.aborted ? null : result
    } catch (error) {
      console.warn('Model test failed:', error)
      if (!over.signal.aborted) setFailed(id)
    }
    setBusy(null)
    return null
  }
  const testAll = async () => {
    const got: Partial<Record<ModelId, Result>> = {}
    setChosen(null)
    setResults({})
    for (const [i, id] of IDS.entries()) {
      setRound(i)
      const result = await test(id)
      if (abort.current?.signal.aborted) return
      // A model that does not run here is left out; the others are still compared.
      if (result) got[id] = result
    }
    setRound(null)
    const winner = choose(got, IDS)
    setChosen(winner)
    if (winner) usePrefs.getState().setModel(winner)
  }
  const quality = qualities(results, IDS)
  const best = round === null && !chosen ? recommended(results, IDS) : null

  return (
    <section className="flex w-full flex-col gap-2 text-sm" aria-label={t('testModels')}>
      <h4 className="font-semibold">{t('testModels')}</h4>
      <p className="opacity-70">{t('testNote')}</p>
      <button type="button" className="btn-primary self-start" disabled={!!busy || round !== null} onClick={() => void testAll()}>{t('testAll')}</button>
      {round !== null && (
        <>
          <p role="status">{t('testingAll').replace('{n}', String(round + 1)).replace('{total}', String(IDS.length)).replace('{model}', MODELS[IDS[round]].label)}</p>
          <ProgressBar value={(round + percent / 125) / IDS.length} label={t('testAll')} />
        </>
      )}
      {chosen && <p role="status" className="font-semibold">{t('testChosen').replace('{model}', MODELS[chosen].label)}</p>}
      <p className="opacity-70">{t('testQualityNote')}</p>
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
                <button type="button" className="btn" aria-label={`${t('test')} ${label}`} disabled={!!busy || round !== null} onClick={() => void test(id)}>{t('test')}</button>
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
                  {Object.keys(results).length > 1 && <p>{t('testQuality').replace('{percent}', String(Math.round(quality[id]! * 100)))}</p>}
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
