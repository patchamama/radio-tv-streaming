import { useEffect, useState } from 'react'
import { useLlm } from '../../shared/llm/config'
import { usePrefs, useT } from '../../shared/i18n/prefs'
import { browserVoices, canSpeak, LLM_VOICES, llmKey, speakInBrowser, speakWithModel, unlockSpeech } from '../../shared/vocabulary/speech-out'
import { NAMES } from '../../shared/vocabulary/words'

const SAMPLE: Record<string, string> = { de: 'Guten Tag, so klingt diese Stimme.', es: 'Buenos días, así suena esta voz.', en: 'Good morning, this is how this voice sounds.', pt: 'Bom dia, assim soa esta voz.', fr: 'Bonjour, voici cette voix.', it: 'Buongiorno, così suona questa voce.' }

/** Which voice says each language, with a button to hear it, for the browser and for the language model. */
export function VoiceOptions({ languages }: { languages: string[] }) {
  const t = useT()
  const engine = usePrefs((s) => s.ttsEngine)
  const voices = usePrefs((s) => s.ttsVoices)
  const llmVoice = usePrefs((s) => s.llmVoice)
  const llm = useLlm()
  const [, setLoaded] = useState(0)
  const [problem, setProblem] = useState('')
  // The browser brings its voices a moment after it starts.
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') return
    const again = () => setLoaded((n) => n + 1)
    speechSynthesis.addEventListener?.('voiceschanged', again)
    return () => speechSynthesis.removeEventListener?.('voiceschanged', again)
  }, [])
  const modelTalks = canSpeak(llm)
  return (
    <fieldset className="space-y-2 text-sm">
      <legend className="font-medium">{t('laVoices')}</legend>
      <label className="flex flex-wrap items-center gap-2">
        {t('laEngine')}
        <select className="field" value={engine} onChange={(e) => usePrefs.setState({ ttsEngine: e.target.value as 'browser' | 'llm' })}>
          <option value="browser">{t('laBrowser')}</option>
          <option value="llm">{t('laModel')}</option>
        </select>
      </label>
      {engine === 'browser' && problem && <p role="status" className="opacity-80">{problem}</p>}
      {engine === 'browser' ? (
        languages.map((lang) => (
          <div key={lang} className="flex flex-wrap items-center gap-2">
            <label className="flex flex-wrap items-center gap-2">
              {NAMES[lang] ?? lang}
              <select className="field" value={voices[lang] ?? ''} onChange={(e) => usePrefs.setState({ ttsVoices: { ...voices, [lang]: e.target.value } })}>
                <option value="">{t('laDefaultVoice')}</option>
                {browserVoices(lang).map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}
              </select>
            </label>
            <button type="button" className="btn" onClick={() => {
              setProblem('')
              unlockSpeech()
              void speakInBrowser(SAMPLE[lang] ?? SAMPLE.en, lang, voices[lang]).then((heard) => !heard && setProblem(t('laNoVoice')))
            }}>{t('laTest')}</button>
          </div>
        ))
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex flex-wrap items-center gap-2">
            {t('laModelVoice')}
            <select className="field" value={llmVoice} onChange={(e) => usePrefs.setState({ llmVoice: e.target.value })}>
              {LLM_VOICES.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
          <button type="button" className="btn" disabled={!modelTalks} onClick={() => {
            setProblem('')
            speakWithModel(SAMPLE.en, llmVoice, llm, llmKey(llm)).then((blob) => {
              const audio = new Audio(URL.createObjectURL(blob))
              audio.onended = () => URL.revokeObjectURL(audio.src)
              return audio.play()
            }).catch((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)))
          }}>{t('laTest')}</button>
          {!modelTalks && <p className="w-full opacity-70">{t('laNeedModel')}</p>}
          {problem && <p role="status" className="w-full">{problem}</p>}
        </div>
      )}
    </fieldset>
  )
}
