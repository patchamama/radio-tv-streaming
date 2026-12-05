import { askCard, parseCard } from './card'
import { DEFAULT_PROMPT } from './config'

const card = { translation: 'casa', sentence: 'La casa es grande.', frequent: ['casa', 'hogar', 'vivienda'], english: 'house', examples: [1, 2, 3, 4, 5].map((n) => ({ text: `Haus ${n}`, translation: `casa ${n}` })) }
const asked = { word: 'Haus', line: 'Das Haus ist groß.', from: 'de', to: 'es' }
const sent: { url: string; headers: Record<string, string>; body: Record<string, unknown> }[] = []
const claude: { options?: Record<string, unknown>; body?: Record<string, unknown> } = {}

vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    constructor(options: Record<string, unknown>) { claude.options = options }
    beta = { messages: { create: async (body: Record<string, unknown>) => (claude.body = body, { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(card) }] }) } }
  },
}))

beforeEach(() => {
  sent.length = 0
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    sent.push({ url, headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) })
    return Response.json({ choices: [{ message: { content: `\`\`\`json\n${JSON.stringify(card)}\n\`\`\`` } }] })
  })
})
afterEach(() => vi.unstubAllGlobals())

const config = { kind: 'openai' as const, url: '', model: '', prompt: DEFAULT_PROMPT }

it('asks OpenAI with the word in its sentence and the editable prompt', async () => {
  expect(await askCard({ ...config, prompt: 'Explain {word} of {sentence} from {from} to {to}.' }, 'k1', asked)).toEqual(card)
  expect(sent[0].url).toBe('https://api.openai.com/v1/chat/completions')
  expect(sent[0].headers.authorization).toBe('Bearer k1')
  expect(JSON.stringify(sent[0].body)).toContain('Explain Haus of Das Haus ist groß. from German to Spanish.')
  expect(JSON.stringify(sent[0].body)).toContain('frequent')
})

it('asks a compatible server at its own address, with no key when it needs none', async () => {
  await askCard({ ...config, kind: 'compatible', url: 'http://localhost:11434/v1/', model: 'llama3.2' }, '', asked)
  expect(sent[0].url).toBe('http://localhost:11434/v1/chat/completions')
  expect(sent[0].headers.authorization).toBeUndefined()
  expect(sent[0].body.model).toBe('llama3.2')
})

it('asks Claude through its library, for an answer in a fixed shape', async () => {
  expect(await askCard({ ...config, kind: 'claude' }, 'k2', asked)).toEqual(card)
  expect(claude.options).toMatchObject({ apiKey: 'k2', dangerouslyAllowBrowser: true })
  expect(claude.body).toMatchObject({ model: 'claude-opus-5-5', fallbacks: 'default', betas: ['server-side-fallback-2026-07-01'], output_config: { format: { type: 'json_schema' } } })
  expect(sent).toEqual([])
})

it('keeps only what has the shape of a card', () => {
  expect(parseCard('Sure! {"translation":"casa","frequent":["casa",3,"hogar","a","b"],"examples":[{"text":"x"},{"text":"y","translation":"z"}]}')).toEqual({ translation: 'casa', sentence: '', frequent: ['casa', 'hogar', 'a'], english: '', examples: [{ text: 'y', translation: 'z' }] })
  expect(() => parseCard('no idea')).toThrow()
  expect(() => parseCard('{"english":"x"}')).toThrow()
})

it('says what the server answered when it refuses', async () => {
  vi.stubGlobal('fetch', async () => new Response('', { status: 401 }))
  await expect(askCard(config, 'bad', asked)).rejects.toThrow('HTTP 401')
})
