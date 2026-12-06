import { usePrefs, useT } from '../../shared/i18n/prefs'
import { RepoSync } from '../../shared/vocabulary/RepoSync'
import { LlmSettings } from './LlmSettings'
import { useVocabulary } from '../../shared/vocabulary/store'
import { NAMES, type Pair } from '../../shared/vocabulary/words'

export function VocabularySection() {
  const t = useT()
  const pair = useVocabulary((s) => s.pair)
  const dataRepo = usePrefs((s) => s.dataRepo)
  const choose = (at: 0 | 1, value: string) => {
    const next: Pair = [...pair]
    // Choosing the other one swaps them: the two are never the same.
    if (value === next[1 - at]) next[1 - at] = next[at]
    next[at] = value
    useVocabulary.setState({ pair: next })
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {([0, 1] as const).map((at) => (
          <select key={at} className="field" aria-label={t(at ? 'secondLanguage' : 'firstLanguage')} value={pair[at]} onChange={(e) => choose(at, e.target.value)}>
            {Object.entries(NAMES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        ))}
      </div>
      <p className="mt-1 text-sm opacity-70">{t('pairNote')}</p>
      <LlmSettings />
      <label className="mt-4 block text-sm">
        {t('dataRepoName')}{' '}
        <input className="field" value={dataRepo} spellCheck={false} onChange={(e) => usePrefs.setState({ dataRepo: e.target.value })} />
      </label>
      <p className="mt-1 text-sm opacity-70">{t('dataRepoNote')}</p>
      <div className="mt-4"><RepoSync /></div>
    </>
  )
}
