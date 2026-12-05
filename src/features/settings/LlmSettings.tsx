import { useT } from '../../shared/i18n/prefs'
import { DEFAULT_MODEL, DEFAULT_PROMPT, KEY_PLATFORM, useLlm, type LlmKind } from '../../shared/llm/config'
import { useSecrets } from '../../shared/secrets'

const NAMES: [LlmKind, string][] = [['openai', 'OpenAI'], ['claude', 'Claude (Anthropic)']]

/** Which outside model writes the word cards, if any, and what it is asked. */
export function LlmSettings() {
  const t = useT()
  const { kind, url, model, prompt } = useLlm()
  const accounts = useSecrets((s) => s.accounts)
  const keyed = kind !== 'off' && accounts?.some((a) => a.platform === KEY_PLATFORM[kind])
  return (
    <div className="mt-4 flex flex-col gap-2">
      <label className="flex flex-wrap items-center gap-2">
        {t('languageModel')}
        <select className="field" value={kind} onChange={(e) => useLlm.setState({ kind: e.target.value as LlmKind, model: '' })}>
          <option value="off">{t('onDeviceOnly')}</option>
          {NAMES.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          <option value="compatible">{t('compatibleServer')}</option>
        </select>
      </label>
      {kind !== 'off' && (
        <>
          {kind === 'compatible' && (
            <label className="flex flex-col gap-1 text-sm">
              {t('serverAddress')}
              <input className="field" type="url" placeholder="http://localhost:11434/v1" value={url} onChange={(e) => useLlm.setState({ url: e.target.value.trim() })} />
            </label>
          )}
          <label className="flex flex-col gap-1 text-sm">
            {t('modelName')}
            <input className="field" placeholder={DEFAULT_MODEL[kind]} value={model} onChange={(e) => useLlm.setState({ model: e.target.value.trim() })} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            {t('promptLabel')}
            <textarea className="field" rows={5} value={prompt} onChange={(e) => useLlm.setState({ prompt: e.target.value })} />
          </label>
          <div><button type="button" className="btn" onClick={() => useLlm.setState({ prompt: DEFAULT_PROMPT })}>{t('restorePrompt')}</button></div>
          <p className="text-sm opacity-70">{t('promptNote')}</p>
          {!keyed && <p className="hint">{t(kind === 'compatible' ? 'keyOptional' : 'keyNeeded').replace('{platform}', KEY_PLATFORM[kind])} <a className="link" href="#settings">{t('accounts')}</a></p>}
          {kind === 'compatible' && <p className="text-sm opacity-70">{t('localServerNote')}</p>}
          <p className="text-sm opacity-70">{t('outsideNote')}</p>
        </>
      )}
    </div>
  )
}
