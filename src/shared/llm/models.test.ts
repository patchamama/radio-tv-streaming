import { listModels } from './models'

const seen: { url: string; auth?: string }[] = []
const answer = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    seen.push({ url, auth: (init.headers as Record<string, string> | undefined)?.authorization })
    return Response.json(body, { status })
  })
beforeEach(() => {
  seen.length = 0
})
afterEach(() => vi.unstubAllGlobals())

it('lists the chat models of OpenAI with the key, and leaves out the rest', async () => {
  answer({ data: [{ id: 'gpt-4o-mini' }, { id: 'text-embedding-3-small' }, { id: 'gpt-4o-realtime-preview' }, { id: 'o3' }, { id: 'whisper-1' }, { id: 'gpt-4o-mini' }] })
  expect(await listModels({ kind: 'openai', url: '' }, 'sk-1')).toEqual(['gpt-4o-mini', 'o3'])
  expect(seen).toEqual([{ url: 'https://api.openai.com/v1/models', auth: 'Bearer sk-1' }])
})

it('lists what is installed in Ollama, from its own address or the usual one', async () => {
  answer({ models: [{ name: 'qwen2.5:7b' }, { name: 'llama3.2:latest' }] })
  expect(await listModels({ kind: 'ollama', url: '' }, '')).toEqual(['llama3.2:latest', 'qwen2.5:7b'])
  expect(seen[0].url).toBe('http://localhost:11434/api/tags')
  await listModels({ kind: 'ollama', url: 'http://pc.local:11434/v1/' }, '')
  expect(seen[1].url).toBe('http://pc.local:11434/api/tags')
})

it('lists the models of a compatible server, and needs its address', async () => {
  answer({ data: [{ id: 'mistral' }, { id: 'phi' }] })
  expect(await listModels({ kind: 'compatible', url: 'http://srv/v1/' }, '')).toEqual(['mistral', 'phi'])
  expect(seen[0].url).toBe('http://srv/v1/models')
  await expect(listModels({ kind: 'compatible', url: '' }, '')).rejects.toThrow('address')
})

it('says so when the key is not accepted, or the answer is not one', async () => {
  answer({}, 401)
  await expect(listModels({ kind: 'openai', url: '' }, 'bad')).rejects.toThrow('not accepted')
  answer({}, 500)
  await expect(listModels({ kind: 'compatible', url: 'http://srv/v1' }, '')).rejects.toThrow('HTTP 500')
  await expect(listModels({ kind: 'claude', url: '' }, '')).rejects.toThrow('key')
})
