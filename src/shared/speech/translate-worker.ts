import { pipeline, type TranslationPipeline } from '@huggingface/transformers'
import { createProgress } from './progress'
import type { Step } from './translate-route'

export type Request = { type: 'load'; id: number; steps: Step[] } | { type: 'run'; id: number; text: string }
export type Reply = { type: 'progress'; id: number; percent: number } | { type: 'done'; id: number; value: string } | { type: 'error'; id: number; message: string }

let chain: { run: TranslationPipeline; prefix: string }[] = []

const post = (reply: Reply) => self.postMessage(reply)

async function handle(data: Request) {
  try {
    if (data.type === 'load') {
      chain = []
      for (const [i, step] of data.steps.entries()) {
        const progress = createProgress()
        // On the processor: the graphics processor is left to the transcription.
        const run = (await pipeline('translation', step.repo, {
          device: 'wasm',
          dtype: 'q8',
          progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
            const percent = p.status === 'progress' ? progress(p) : null
            if (percent !== null) post({ type: 'progress', id: data.id, percent: Math.round((i * 100 + percent) / data.steps.length) })
          },
        })) as TranslationPipeline
        chain.push({ run, prefix: step.prefix ?? '' })
      }
      return post({ type: 'done', id: data.id, value: '' })
    }
    let text = data.text
    for (const { run, prefix } of chain) {
      const output = await run(prefix + text)
      text = ([output].flat()[0] as { translation_text: string }).translation_text
    }
    post({ type: 'done', id: data.id, value: text })
  } catch (error) {
    post({ type: 'error', id: data.id, message: error instanceof Error ? error.message : String(error) })
  }
}

let queue = Promise.resolve()
self.onmessage = ({ data }: MessageEvent<Request>) => {
  queue = queue.then(() => handle(data))
}
