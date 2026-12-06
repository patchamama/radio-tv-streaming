import { useState } from 'react'
import { useT } from '../../shared/i18n/prefs'
import { askCard } from '../../shared/llm/card'
import { DEFAULT_MODEL, DEFAULT_PROMPT, KEY_PLATFORM, OLLAMA_URL, useLlm, type LlmKind } from '../../shared/llm/config'
import { listModels } from '../../shared/llm/models'
import { useSecrets } from '../../shared/secrets'

const NAMES: [LlmKind, string][] = [['openai', 'OpenAI'], ['claude', 'Anthropic (Claude)']]

/** Which outside model writes the word cards, if any: service, key, model, and a test that all of it works. Can be folded away. */
export function LlmSettings() {
  const t = useT()
  const { kind, url, model, prompt } = useLlm()
  const accounts = useSecrets((s) => s.accounts)
  const [open, setOpen] = useState(false)
  const [models, setModels] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [verdict, setVerdict] = useState<'untested' | 'ready' | 'failed'>('untested')
  const on = kind !== 'off'
  const account = on ? accounts?.find((a) => a.platform === KEY_PLATFORM[kind]) : undefined
  const needsKey = kind === 'openai' || kind === 'claude'
  const key = account?.fields.key ?? ''
  const [typed, setTyped] = useState<string | null>(null)
  const shown = typed ?? key
  const status = !on ? t('aiDevice') : verdict === 'ready' ? t('aiReady') : needsKey && !key ? t('aiNeedsKey') : t('aiUntested')

  const change = (patch: Partial<ReturnType<typeof useLlm.getState>>) => {
    useLlm.setState(patch)
    setVerdict('untested')
    setNote('')
  }
  const saveKey = async (value: string) => {
    const secrets = useSecrets.getState()
    if (!secrets.accounts || value === key) return
    const platform = KEY_PLATFORM[kind as Exclude<LlmKind, 'off'>]
    const rest = secrets.accounts.filter((a) => a.platform !== platform)
    await secrets.save(value ? [...rest, { id: account?.id ?? crypto.randomUUID(), platform, label: platform, fields: { key: value } }] : rest)
    setTyped(null)
  }
  const fetchModels = async () => {
    setNote('…')
    try {
      const found = await listModels({ kind, url }, shown)
      setModels(found)
      setNote(t('aiModelsFound').replace('{count}', String(found.length)))
    } catch (error) {
      setNote(t('aiTestFail').replace('{error}', error instanceof Error ? error.message : String(error)))
    }
  }
  const test = async () => {
    setNote('…')
    const started = Date.now()
    try {
      const card = await askCard(useLlm.getState(), shown, { word: 'Haus', line: 'Das Haus ist groß.', from: 'de', to: 'es' })
      setVerdict('ready')
      setNote(t('aiTestOk').replace('{word}', 'Haus').replace('{translation}', card.translation).replace('{seconds}', ((Date.now() - started) / 1000).toFixed(1)))
    } catch (error) {
      setVerdict('failed')
      setNote(t('aiTestFail').replace('{error}', error instanceof Error ? error.message : String(error)))
    }
  }

  return (
    <section className="ai-panel" aria-label={t('aiPanel')}>
      <header className="ai-head">
        <div>
          <h4 className="ai-title">{t('aiPanel')}</h4>
          <p className="text-sm opacity-70">{t('aiIntro')}</p>
        </div>
        <span className={`ai-badge ai-${on ? verdict : 'off'}`}>{status}</span>
        <button type="button" className="btn" aria-expanded={open} aria-controls="ai-options" onClick={() => setOpen(!open)}>{t(open ? 'aiHide' : 'aiShow')}</button>
      </header>
      {open && (
        <div id="ai-options" className="ai-body">
          <label className="ai-field">
            <span>{t('aiService')}</span>
            <select className="field" value={kind} onChange={(e) => {
              setModels([])
              setTyped(null)
              change({ kind: e.target.value as LlmKind, model: '' })
            }}>
              <option value="off">{t('aiDevice')}</option>
              {NAMES.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
              <option value="ollama">{t('aiOllama')}</option>
              <option value="compatible">{t('compatibleServer')}</option>
            </select>
          </label>
          {on && (
            <>
              {(kind === 'compatible' || kind === 'ollama') && (
                <label className="ai-field">
                  <span>{t('serverAddress')}</span>
                  <input className="field" type="url" placeholder={OLLAMA_URL} value={url} onChange={(e) => change({ url: e.target.value.trim() })} />
                </label>
              )}
              <div className="ai-field">
                <label htmlFor="ai-key">{t('aiKey')}</label>
                <input id="ai-key" className="field" type="password" autoComplete="off" placeholder={needsKey ? 'sk-…' : t('keyOptional').replace('{platform}', KEY_PLATFORM[kind])} value={shown} disabled={!accounts} onChange={(e) => {
                  setTyped(e.target.value)
                  setVerdict('untested')
                }} onBlur={() => void saveKey(shown.trim())} />
                <small className="opacity-70">{accounts ? (key ? t('aiKeyStored') : '') : t('aiKeyLocked')} {!accounts && <a className="link" href="#settings">{t('accounts')}</a>}</small>
              </div>
              <div className="ai-field">
                <label htmlFor="ai-model">{t('aiModel')}</label>
                <div className="flex flex-wrap items-center gap-2">
                  <input id="ai-model" className="field min-w-48 flex-1" list="ai-models" placeholder={DEFAULT_MODEL[kind]} value={model} onChange={(e) => change({ model: e.target.value.trim() })} />
                  <datalist id="ai-models">{models.map((m) => <option key={m} value={m} />)}</datalist>
                  <button type="button" className="btn" onClick={() => void fetchModels()}>{t('aiGetModels')}</button>
                </div>
                {models.length > 0 && (
                  <select className="field" size={Math.min(6, models.length)} aria-label={t('aiPickModel')} value={models.includes(model) ? model : ''} onChange={(e) => change({ model: e.target.value })}>
                    {models.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="btn-primary" onClick={() => void test()}>{t('aiTest')}</button>
                {note && <p role="status" className={`text-sm ${verdict === 'failed' ? 'practice-answer-wrong' : ''}`}>{note}</p>}
              </div>
              <details className="ai-advanced">
                <summary>{t('aiAdvanced')}</summary>
                <label className="flex flex-col gap-1 text-sm">
                  {t('promptLabel')}
                  <textarea className="field" rows={5} value={prompt} onChange={(e) => useLlm.setState({ prompt: e.target.value })} />
                </label>
                <div className="mt-2"><button type="button" className="btn" onClick={() => useLlm.setState({ prompt: DEFAULT_PROMPT })}>{t('restorePrompt')}</button></div>
                <p className="mt-2 text-sm opacity-70">{t('promptNote')}</p>
              </details>
              {kind === 'compatible' && <p className="text-sm opacity-70">{t('localServerNote')}</p>}
              <p className="text-sm opacity-70">{t('outsideNote')}</p>
            </>
          )}
        </div>
      )}
    </section>
  )
}
