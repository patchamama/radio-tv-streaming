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

/** The sentences being said: Safari forgets an utterance nobody holds, and then never tells that it ended. */
const saying = new Set<SpeechSynthesisUtterance>()

/**
 * Wakes the voices where the browser only allows sound after a touch (iPad, iPhone): to be called as the button is pressed,
 * before anything is waited for. Said at no volume, nobody hears it.
 */
export function unlockSpeech() {
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return
  try {
    const wake = new SpeechSynthesisUtterance(' ')
    wake.volume = 0
    saying.add(wake)
    wake.onend = wake.onerror = () => saying.delete(wake)
    speechSynthesis.speak(wake)
  } catch {
    // No voices, nothing to wake.
  }
}

/**
 * Says a text with a voice of the browser and answers when it is over. True if it was heard begin; false if the browser said nothing.
 * It never waits for ever: some browsers do not tell when a voice is over, so it goes on after the time the text can take.
 */
export function speakInBrowser(text: string, lang: string, voiceName?: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined' || !text.trim()) return resolve(false)
    const say = new SpeechSynthesisUtterance(text)
    say.lang = VOICE_LANG[lang] ?? lang
    say.volume = 1
    say.rate = 1
    const voice = voiceName ? browserVoices(lang).find((v) => v.name === voiceName) : undefined
    if (voice) {
      say.voice = voice
      // The language of the voice, as it spells it, is the one Safari follows.
      say.lang = voice.lang
    }
    saying.add(say)
    let started = false
    let over = false
    const finish = () => {
      if (over) return
      over = true
      clearTimeout(limit)
      clearTimeout(silent)
      saying.delete(say)
      resolve(started)
    }
    say.onstart = () => void (started = true)
    say.onend = finish
    say.onerror = finish
    const limit = setTimeout(finish, 4000 + text.length * 150)
    // Nothing begun after a while: the browser is not going to say it.
    const silent = setTimeout(() => {
      if (!started && !speechSynthesis.speaking) finish()
    }, 3000)
    try {
      if (speechSynthesis.paused) speechSynthesis.resume()
      const busy = speechSynthesis.speaking || speechSynthesis.pending
      // A queue left stuck by an earlier sentence is cleared; the new one goes after a breath, which Safari needs.
      if (busy) speechSynthesis.cancel()
      setTimeout(() => speechSynthesis.speak(say), busy ? 80 : 0)
    } catch {
      finish()
    }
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
