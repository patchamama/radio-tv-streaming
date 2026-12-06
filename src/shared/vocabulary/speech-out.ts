import { DEFAULT_MODEL, KEY_PLATFORM, serverOf, type LlmConfig } from '../llm/config'
import { useSecrets } from '../secrets'

/** The voices a language model can speak with. */
export const LLM_VOICES = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer'] as const

const VOICE_LANG: Record<string, string> = { de: 'de-DE', es: 'es-ES', en: 'en-GB', pt: 'pt-PT', fr: 'fr-FR', it: 'it-IT' }

/** The voices the browser has for a language, by name. */
export function browserVoices(lang: string): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === 'undefined') return []
  return speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()))
}

/** Says a text with a voice of the browser and answers when it is over (or when it cannot be said). */
export function speakInBrowser(text: string, lang: string, voiceName?: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return resolve()
    const say = new SpeechSynthesisUtterance(text)
    say.lang = VOICE_LANG[lang] ?? lang
    const voice = voiceName ? browserVoices(lang).find((v) => v.name === voiceName) : undefined
    if (voice) say.voice = voice
    say.onend = () => resolve()
    say.onerror = () => resolve()
    speechSynthesis.speak(say)
  })
}

/** The key of the service of the language model, from the vault; empty while it is locked. */
export function llmKey(config: Pick<LlmConfig, 'kind'>): string {
  const { kind } = config
  if (kind === 'off') return ''
  return useSecrets.getState().accounts?.find((a) => a.platform === KEY_PLATFORM[kind])?.fields.key?.trim() ?? ''
}

/** Whether the language model chosen can turn text into speech: the services that follow the speech interface of OpenAI. */
export const canSpeak = (config: Pick<LlmConfig, 'kind' | 'url'>) => config.kind === 'openai' || ((config.kind === 'compatible' || config.kind === 'ollama') && /^https?:\/\//i.test(serverOf(config)))

/** A text spoken by the language model, as an MP3. */
export async function speakWithModel(text: string, voice: string, config: LlmConfig, key: string, signal?: AbortSignal): Promise<Blob> {
  if (!canSpeak(config)) throw new Error('The language model chosen cannot speak')
  const base = config.kind === 'openai' ? 'https://api.openai.com/v1' : serverOf(config)
  const model = config.kind === 'openai' ? 'gpt-4o-mini-tts' : config.model.trim() || DEFAULT_MODEL[config.kind === 'ollama' ? 'ollama' : 'compatible']
  const res = await fetch(`${base.replace(/\/+$/, '')}/audio/speech`, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', ...(key && { authorization: `Bearer ${key}` }) },
    body: JSON.stringify({ model, voice, input: text, response_format: 'mp3' }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.blob()
}
