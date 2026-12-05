import { transcribeAll } from '../../features/transcription/full'
import { addLine, withoutRepeats } from './repeats'

const line = (start: number, text: string) => ({ start, end: start + 2, text })

it('writes a line said several times in a row only once, until its last time', () => {
  const all = withoutRepeats([line(0, 'Das war es.'), line(2, 'das war es'), line(4, 'Das war es!'), line(6, 'Danke'), line(8, 'Das war es.')])
  expect(all.map((l) => [l.text, l.start, l.end])).toEqual([['Das war es.', 0, 6], ['Danke', 6, 8], ['Das war es.', 8, 10]])
})

it('leaves different lines, also those without letters, apart', () => {
  expect(addLine([line(0, '...')], line(2, '♪'))).toHaveLength(2)
  expect(addLine([line(0, '...')], line(2, '...'))).toHaveLength(1)
  expect(addLine([line(0, 'Um 10')], line(2, 'Um 11'))).toHaveLength(2)
})

it('does so for a whole file', async () => {
  const chunks = (async function* () {
    for (const start of [0, 10]) yield { audio: new Float32Array([0.5]), start, end: start + 10 }
  })()
  const lines = await transcribeAll(chunks, { duration: 20, recognize: async () => [{ start: 0, end: 2, text: 'Hallo' }], signal: new AbortController().signal, onProgress: () => {} })
  expect(lines).toEqual([{ start: 0, end: 12, text: 'Hallo' }])
})
