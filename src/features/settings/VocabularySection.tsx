import { usePrefs, useT, type BeepSound } from '../../shared/i18n/prefs'
import { beep } from '../vocabulary/beep'
import { VoiceOptions } from '../vocabulary/VoiceOptions'
import { giphyKey } from '../../shared/giphy'
import { SyncSections } from '../../shared/vocabulary/SyncSections'
import { SyncGuide } from '../../shared/vocabulary/SyncGuide'
import { RepoSync } from '../../shared/vocabulary/RepoSync'
import { LlmSettings } from './LlmSettings'
import { useVocabulary } from '../../shared/vocabulary/store'
import { NAMES, type Pair } from '../../shared/vocabulary/words'

export function VocabularySection() {
  const t = useT()
  const pair = useVocabulary((s) => s.pair)
  const beepPause = usePrefs((s) => s.beepPause)
  const beepSound = usePrefs((s) => s.beepSound)
  const giphy = usePrefs((s) => s.giphy)
  const feedback = usePrefs((s) => s.feedback)
  const owl = usePrefs((s) => s.owl)
  const wordSound = usePrefs((s) => s.wordSound)
  const voice = usePrefs((s) => s.voice)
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
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="flex flex-wrap items-center gap-2">
          {t('beepSoundLabel')}
          <select className="field" value={beepSound} onChange={(e) => usePrefs.setState({ beepSound: e.target.value as BeepSound })}>
            {([['off', 'beepOff'], ['beep', 'beepBeep'], ['soft', 'beepSoft'], ['sharp', 'beepSharp'], ['bell', 'beepBell'], ['click', 'beepClick']] as const).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
          </select>
        </label>
        <button type="button" className="btn" disabled={beepSound === 'off'} onClick={() => {
          beep('start')
          setTimeout(() => beep('end'), 700)
        }}>{t('beepTry')}</button>
      </div>
      <label className="mt-3 flex flex-wrap items-center gap-2">
        {t('beepPauseLabel')}
        <select className="field" value={beepPause} onChange={(e) => usePrefs.setState({ beepPause: Number(e.target.value) })}>
          {[0, 0.25, 0.5, 0.75, 1, 1.5, 2].map((v) => <option key={v} value={v}>{v === 0 ? t('noPause') : `${v} ${t('seconds')}`}</option>)}
        </select>
      </label>
      <p className="mt-1 text-sm opacity-70">{t('beepPauseNote')}</p>
      <label className="mt-3 flex items-center gap-2">
        <input type="checkbox" checked={feedback} onChange={(e) => usePrefs.setState({ feedback: e.target.checked })} />
        {t('feedbackLabel')}
      </label>
      <label className="mt-2 flex flex-wrap items-center gap-2">
        {t('voiceLabel')}
        <select className="field" value={voice} onChange={(e) => usePrefs.setState({ voice: e.target.value as 'word' | 'app' | 'off' })}>
          <option value="word">{t('voiceWord')}</option>
          <option value="app">{t('voiceApp')}</option>
          <option value="off">{t('voiceOff')}</option>
        </select>
      </label>
      <label className="mt-2 flex items-center gap-2">
        <input type="checkbox" checked={wordSound} onChange={(e) => usePrefs.setState({ wordSound: e.target.checked })} />
        {t('wordSoundLabel')}
      </label>
      <label className="mt-2 flex items-center gap-2">
        <input type="checkbox" checked={owl} onChange={(e) => usePrefs.setState({ owl: e.target.checked })} />
        {t('owlLabel')}
      </label>
      <label className="mt-2 flex items-center gap-2">
        <input type="checkbox" checked={giphy} onChange={(e) => usePrefs.setState({ giphy: e.target.checked })} />
        {t('giphyLabel')}
      </label>
      {giphy && <p className="mt-1 text-sm opacity-70">{giphyKey() ? t('giphyKeyFound') : t('giphyNeedKey')}</p>}
      <div className="mt-3"><VoiceOptions languages={[...pair]} /></div>
      <LlmSettings />
      <div className="mt-4"><SyncGuide /></div>
      <div className="mt-3"><SyncSections /></div>
      <div className="mt-4"><RepoSync /></div>
    </>
  )
}
