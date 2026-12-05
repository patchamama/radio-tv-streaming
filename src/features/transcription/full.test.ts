// @vitest-environment node
import { downloadAudio, transcribeAll } from './full'

it('reports download progress and returns the whole file', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(new ReadableStream({
    start(c) {
      c.enqueue(new Uint8Array(50))
      c.enqueue(new Uint8Array(50))
      c.close()
    },
  }), { headers: { 'content-length': '100' } })))
  const progress: number[] = []
  const data = await downloadAudio('https://x.test/a.mp3', new AbortController().signal, (p) => progress.push(p))
  expect(data).toHaveLength(100)
  expect(progress).toEqual([0.5, 1])
})

it('transcribes every segment with absolute timestamps and progress', async () => {
  async function* chunks() {
    yield { audio: new Float32Array([0.5]), start: 0, end: 30 }
    yield { audio: new Float32Array([0.5]), start: 30, end: 60 }
  }
  const progress: number[] = []
  const said = [' Hallo ', ' Tschüss ']
  const lines = await transcribeAll(chunks(), {
    duration: 60,
    recognize: async () => [{ start: 2, end: 4, text: said.shift()! }],
    signal: new AbortController().signal,
    onProgress: (p) => progress.push(p),
  })
  expect(lines).toEqual([{ start: 2, end: 4, text: 'Hallo' }, { start: 32, end: 34, text: 'Tschüss' }])
  expect(progress).toEqual([0.5, 1])
})
