import { pipeline, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers'

export type Request =
  | { type: 'load'; id: number; repo: string; gpu: boolean }
  | { type: 'run'; id: number; audio: Float32Array; language: string }

export type Reply =
  | { type: 'progress'; id: number; percent: number }
  | { type: 'done'; id: number; value: string }
  | { type: 'error'; id: number; message: string }

let recognizer: AutomaticSpeechRecognitionPipeline | null = null

const post = (reply: Reply) => self.postMessage(reply)

async function load(id: number, repo: string, gpu: boolean): Promise<'webgpu' | 'wasm'> {
  const device = gpu ? 'webgpu' : 'wasm'
  try {
    recognizer = (await pipeline('automatic-speech-recognition', repo, {
      device,
      dtype: gpu ? { encoder_model: 'fp32', decoder_model_merged: 'q4' } : 'q8',
      progress_callback: (p: { status: string; progress?: number }) => {
        if (p.status === 'progress') post({ type: 'progress', id, percent: Math.round(p.progress ?? 0) })
      },
    })) as AutomaticSpeechRecognitionPipeline
    return device
  } catch (error) {
    if (gpu) return load(id, repo, false)
    throw error
  }
}

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    if (data.type === 'load') {
      post({ type: 'done', id: data.id, value: await load(data.id, data.repo, data.gpu) })
      return
    }
    const output = await recognizer!(data.audio, { language: data.language, task: 'transcribe' })
    post({ type: 'done', id: data.id, value: [output].flat()[0].text })
  } catch (error) {
    post({ type: 'error', id: data.id, message: error instanceof Error ? error.message : String(error) })
  }
}
