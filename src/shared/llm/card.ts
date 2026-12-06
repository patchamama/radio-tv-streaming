import { DEFAULT_MODEL, serverOf, type LlmConfig } from './config'

export interface Card {
  translation: string
  /** The sentence, translated. */
  sentence: string
  /** The most frequent translations of the word. */
  frequent: string[]
  english: string
  examples: { text: string; translation: string }[]
}

export interface Asked {
  word: string
  line: string
  from: string
  to: string
}

const ENGLISH: Record<string, string> = { de: 'German', en: 'English', es: 'Spanish', pt: 'Portuguese' }

const text = { type: 'string' }
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['translation', 'sentence', 'frequent', 'english', 'examples'],
  properties: {
    translation: text,
    sentence: text,
    frequent: { type: 'array', items: text },
    english: text,
    examples: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['text', 'translation'], properties: { text, translation: text } } },
  },
}

/** Added after the editable prompt, so that no change to it can lose the shape of the answer. */
const shape = (from: string, to: string) =>
  `Answer only with a JSON object: {"translation": the best translation into ${to} in this context, "sentence": the sentence translated into ${to}, "frequent": the 3 most frequent translations of the word into ${to}, "english": its translation into English, "examples": 5 items {"text": an example sentence in ${from}, "translation": it in ${to}}}.`

const question = (prompt: string, a: Asked) => {
  const values: Record<string, string> = { word: a.word, sentence: a.line, from: ENGLISH[a.from] ?? a.from, to: ENGLISH[a.to] ?? a.to }
  return `${prompt.replace(/\{(word|sentence|from|to)\}/g, (_m, name: string) => values[name])}\n\n${shape(values.from, values.to)}`
}

const short = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 500) : '')

/** The answer comes from outside: only what has the expected shape is kept. */
export function parseCard(answer: string): Card {
  const from = answer.indexOf('{')
  const data = JSON.parse(answer.slice(from, answer.lastIndexOf('}') + 1)) as Record<string, unknown>
  const translation = short(data.translation)
  if (from < 0 || !translation) throw new Error('The answer holds no translation')
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
  return {
    translation,
    sentence: short(data.sentence),
    frequent: list(data.frequent).map(short).filter(Boolean).slice(0, 3),
    english: short(data.english),
    examples: list(data.examples)
      .map((e) => ({ text: short((e as { text?: unknown } | null)?.text), translation: short((e as { translation?: unknown } | null)?.translation) }))
      .filter((e) => e.text && e.translation)
      .slice(0, 5),
  }
}

async function askClaude(model: string, apiKey: string, content: string) {
  // Loaded only when Claude is the chosen service.
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  // The key is the reader's own, kept encrypted in this browser and sent only to Anthropic.
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
  const response = await client.beta.messages.create({
    model,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    messages: [{ role: 'user', content }],
  })
  if (response.stop_reason === 'refusal') throw new Error('The model declined to answer')
  return response.content.map((block) => (block.type === 'text' ? block.text : '')).join('')
}

async function askCompletions(base: string, model: string, key: string, content: string, strict: boolean) {
  const res = await fetch(`${base.replace(/\/+$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(key && { authorization: `Bearer ${key}` }) },
    // Not every compatible server knows how to be asked for JSON.
    body: JSON.stringify({ model, messages: [{ role: 'user', content }], ...(strict && { response_format: { type: 'json_object' } }) }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  return data.choices?.[0]?.message?.content ?? ''
}

export async function askCard(config: LlmConfig, key: string, asked: Asked): Promise<Card> {
  if (config.kind === 'off') throw new Error('No language model is chosen')
  const model = config.model.trim() || DEFAULT_MODEL[config.kind]
  const content = question(config.prompt, asked)
  if (config.kind === 'claude') return parseCard(await askClaude(model, key, content))
  const compatible = config.kind === 'compatible' || config.kind === 'ollama'
  const server = serverOf(config)
  if (compatible && !/^https?:\/\//i.test(server)) throw new Error('The server address is missing')
  return parseCard(await askCompletions(compatible ? server : 'https://api.openai.com/v1', model, key, content, !compatible))
}
