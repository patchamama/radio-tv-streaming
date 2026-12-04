import { createEngine } from './engine'

const sent: { gpu?: boolean }[] = []
beforeEach(() => {
  sent.length = 0
  vi.stubGlobal('Worker', class {
    onmessage: ((e: unknown) => void) | null = null
    onerror = null
    postMessage(message: { id: number; gpu?: boolean }) {
      sent.push(message)
      queueMicrotask(() => this.onmessage?.({ data: { type: 'done', id: message.id, value: 'wasm' } }))
    }
    terminate() {}
  })
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { gpu: { requestAdapter: async () => ({}) } }))
})
afterEach(() => vi.unstubAllGlobals())

const on = (userAgent: string, touches = 0) => {
  Object.defineProperty(navigator, 'userAgent', { value: userAgent, configurable: true })
  Object.defineProperty(navigator, 'maxTouchPoints', { value: touches, configurable: true })
}

it.each([
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X)', 5, false],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5, false],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0, true],
])('uses the processor on iPhone and iPad, where the graphics memory closes the page (%s, %i)', async (agent, touches, gpu) => {
  on(agent, touches)
  await createEngine().load('repo', () => {})
  expect(sent[0].gpu).toBe(gpu)
})
