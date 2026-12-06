import { canSpeak, llmKey, speakWithModel } from './speech-out'
import { useSecrets } from '../secrets'
import { DEFAULT_PROMPT, type LlmConfig } from '../llm/config'

const config = (kind: LlmConfig['kind'], url = ''): LlmConfig => ({ kind, url, model: '', prompt: DEFAULT_PROMPT })
afterEach(() => vi.unstubAllGlobals())

it('knows which services can speak: OpenAI and the servers that follow its speech interface, not Claude', () => {
  expect(canSpeak(config('openai'))).toBe(true)
  expect(canSpeak(config('claude'))).toBe(false)
  expect(canSpeak(config('off'))).toBe(false)
  expect(canSpeak(config('compatible', 'https://tts.example/v1'))).toBe(true)
  expect(canSpeak(config('compatible'))).toBe(false)
})

it('asks the speech interface for an MP3 with the voice, and sends the key only to it', async () => {
  const fetchMock = vi.fn(async () => new Response(new Blob(['mp3'])))
  vi.stubGlobal('fetch', fetchMock)
  await speakWithModel('casa', 'nova', config('openai'), 'KEY')
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, { headers: Record<string, string>; body: string }]
  expect(url).toBe('https://api.openai.com/v1/audio/speech')
  expect(init.headers.authorization).toBe('Bearer KEY')
  expect(JSON.parse(init.body)).toMatchObject({ voice: 'nova', input: 'casa', response_format: 'mp3' })
  await expect(speakWithModel('x', 'nova', config('claude'), 'K')).rejects.toThrow('cannot speak')
})

it('takes the key of the service from the unlocked vault', () => {
  useSecrets.setState({ accounts: [{ id: 'o', platform: 'openai', label: 'o', fields: { key: ' sk-1 ' } }] })
  expect(llmKey({ kind: 'openai' })).toBe('sk-1')
  expect(llmKey({ kind: 'claude' })).toBe('')
  useSecrets.setState({ accounts: null })
  expect(llmKey({ kind: 'openai' })).toBe('')
})
