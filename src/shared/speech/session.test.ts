// @vitest-environment node
import { transcribe, type Line } from './session'

async function* three() {
  yield { audio: new Float32Array([0.5]), start: 0, end: 10 }
  yield { audio: new Float32Array(1), start: 10, end: 20 }
  yield { audio: new Float32Array([0.5]), start: 20, end: 30 }
}

it('emits one line per audible segment', async () => {
  const lines: Line[] = []
  const recognize = vi.fn(async () => ' Hallo ')
  await transcribe(three(), { recognize, position: () => 0, signal: new AbortController().signal, onLine: (l) => lines.push(l) })
  expect(lines).toEqual([{ start: 0, end: 10, text: 'Hallo' }, { start: 20, end: 30, text: 'Hallo' }])
  expect(recognize).toHaveBeenCalledTimes(2)
})

it('skips audio the listener already passed and stops when aborted', async () => {
  const abort = new AbortController()
  const lines: Line[] = []
  await transcribe(three(), { recognize: async () => 'x', position: () => 55, signal: abort.signal, onLine: (l) => { lines.push(l); abort.abort() } })
  expect(lines.map((l) => l.start)).toEqual([20])
})

it('keeps the time of every word, counted from where its sound stands', async () => {
  const lines: Line[] = []
  await transcribe(three(), { recognize: async () => ({ text: 'Guten Tag', words: [{ text: 'Guten', start: 0.5, end: 1 }, { text: 'Tag', start: 1, end: 99 }] }), position: () => 0, signal: new AbortController().signal, onLine: (l) => lines.push(l) })
  expect(lines[1].words).toEqual([{ text: 'Guten', start: 20.5, end: 21 }, { text: 'Tag', start: 21, end: 30 }])
})
