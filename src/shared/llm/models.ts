import { OLLAMA_URL, serverOf, type LlmConfig } from './config'

const base = (url: string) => url.replace(/\/+$/, '')
const names = (list: unknown, field: string) =>
  (Array.isArray(list) ? list : []).map((item) => (item as Record<string, unknown> | null)?.[field]).filter((n): n is string => typeof n === 'string' && !!n)

async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const res = await fetch(url, { headers })
  if (res.status === 401 || res.status === 403) throw new Error('The key is not accepted')
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

/** The models a service offers, asked with the key of the reader. */
export async function listModels(config: Pick<LlmConfig, 'kind' | 'url'>, key: string): Promise<string[]> {
  const auth: Record<string, string> = key ? { authorization: `Bearer ${key}` } : {}
  let found: string[] = []
  if (config.kind === 'openai') {
    // The service lists everything it has: only the models that answer in chat are of use.
    found = names(((await getJson('https://api.openai.com/v1/models', auth)) as { data?: unknown }).data, 'id').filter((n) => /^(gpt|o\d|chatgpt)/.test(n) && !/(audio|realtime|image|tts|transcribe|embedding|search|moderation)/.test(n))
  } else if (config.kind === 'claude') {
    if (!key) throw new Error('A key is needed')
    const { default: Anthropic } = await import('@anthropic-ai/sdk')
    const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true })
    found = names((await client.models.list({ limit: 100 })).data, 'id')
  } else if (config.kind === 'ollama') {
    const server = base(serverOf(config) || OLLAMA_URL)
    // Ollama lists what is installed in its own way; the compatible list is the fallback.
    try {
      found = names(((await getJson(`${server.replace(/\/v1$/, '')}/api/tags`)) as { models?: unknown }).models, 'name')
    } catch {
      found = names(((await getJson(`${server}/models`, auth)) as { data?: unknown }).data, 'id')
    }
  } else if (config.kind === 'compatible') {
    if (!/^https?:\/\//i.test(config.url)) throw new Error('The server address is missing')
    found = names(((await getJson(`${base(config.url)}/models`, auth)) as { data?: unknown }).data, 'id')
  }
  return [...new Set(found)].sort((a, b) => a.localeCompare(b))
}
