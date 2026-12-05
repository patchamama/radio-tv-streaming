import { createTranslator } from './translator'

// The models translate one sentence: given two, they may answer with only one of them.
class OneSentence {
  onmessage: ((e: { data: unknown }) => void) | null = null
  postMessage(m: { id: number; type: string; text?: string }) {
    const value = m.type === 'load' ? '' : `<${m.text!.split(/(?<=\.) /).at(-1)}>`
    queueMicrotask(() => this.onmessage?.({ data: { type: 'done', id: m.id, value } }))
  }
  terminate() {}
}

it('translates every sentence of a text, not only the last', async () => {
  vi.stubGlobal('Worker', OneSentence)
  const translator = createTranslator('de', 'es')
  await translator.load(() => {})
  expect(await translator.translate('Das ist gut. Er kommt.')).toBe('<Das ist gut.> <Er kommt.>')
  translator.close()
  vi.unstubAllGlobals()
})
