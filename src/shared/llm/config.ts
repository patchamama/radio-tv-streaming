import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Platform } from '../secrets'

export type LlmKind = 'off' | 'openai' | 'claude' | 'ollama' | 'compatible'

export interface LlmConfig {
  kind: LlmKind
  /** Address of a compatible server. */
  url: string
  /** Empty uses the usual model of the service. */
  model: string
  prompt: string
}

export const DEFAULT_PROMPT =
  'You are helping someone learn {from}. Explain the word or expression "{word}" as it is used in this sentence of a broadcast: "{sentence}". Translate into {to}, taking that context into account; the sentence comes from speech recognition and may hold mistakes.'

export const DEFAULT_MODEL: Record<Exclude<LlmKind, 'off'>, string> = { openai: 'gpt-4o-mini', claude: 'claude-opus-5-5', ollama: 'llama3.2', compatible: 'llama3.2' }

/** The entry of the vault that holds the key of each service. */
export const KEY_PLATFORM: Record<Exclude<LlmKind, 'off'>, Platform> = { openai: 'openai', claude: 'anthropic', ollama: 'compatible', compatible: 'compatible' }

/** Where a local Ollama server answers when no other address is given. */
export const OLLAMA_URL = 'http://localhost:11434/v1'

/** The address of the server for the kinds that have one of their own. */
export const serverOf = (config: Pick<LlmConfig, 'kind' | 'url'>) => (config.kind === 'ollama' ? config.url.trim() || OLLAMA_URL : config.url.trim())

export const useLlm = create<LlmConfig>()(persist(() => ({ kind: 'off' as LlmKind, url: '', model: '', prompt: DEFAULT_PROMPT }), { name: 'rg-llm' }))
