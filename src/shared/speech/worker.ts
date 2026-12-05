import { pipeline, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers'
import { createProgress } from './progress'

export type Request =
  | { type: 'load'; id: number; repo: string; gpu: boolean; compact?: boolean }
  | { type: 'run'; id: number; audio: Float32Array; language: string }

export type Reply =
  | { type: 'progress'; id: number; percent: number }
  | { type: 'done'; id: number; value: string }
  | { type: 'error'; id: number; message: string }

let recognizer: AutomaticSpeechRecognitionPipeline | null = null

const post = (reply: Reply) => self.postMessage(reply)

async function load(id: number, repo: string, gpu: boolean, compact: boolean): Promise<'webgpu' | 'wasm'> {
  const device = gpu ? 'webgpu' : 'wasm'
  const progress = createProgress()
  try {
    recognizer = (await pipeline('automatic-speech-recognition', repo, {
      device,
      dtype: gpu ? { encoder_model: compact ? 'q4' : 'fp32', decoder_model_merged: 'q4' } : 'q8',
      progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
        const percent = p.status === 'progress' ? progress(p) : null
        if (percent !== null) post({ type: 'progress', id, percent })
      },
    })) as AutomaticSpeechRecognitionPipeline
    return device
  } catch (error) {
    if (gpu) return load(id, repo, false, compact)
    throw error
  }
}

/** One thing at a time: a model cannot work on two requests, and a former user may have left one running. */
let queue = Promise.resolve()
self.onmessage = ({ data }: MessageEvent<Request>) => {
  queue = queue.then(() => handle(data))
}

async function handle(data: Request) {
  try {
    if (data.type === 'load') {
      post({ type: 'done', id: data.id, value: await load(data.id, data.repo, data.gpu, !!data.compact) })
      return
    }
    const output = await recognizer!(data.audio, { language: data.language, task: 'transcribe', return_timestamps: 'word' })
    const result = [output].flat()[0]
    const seconds = data.audio.length / 16_000
    const words = (result.chunks ?? []).map(({ timestamp: [start, end], text }) => ({ start, end: end ?? seconds, text }))
    post({ type: 'done', id: data.id, value: JSON.stringify({ text: result.text, words }) })
  } catch (error) {
    post({ type: 'error', id: data.id, message: error instanceof Error ? error.message : String(error) })
  }
}
