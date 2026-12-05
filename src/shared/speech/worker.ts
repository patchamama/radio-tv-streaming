import { AutoModel, AutoModelForAudioFrameClassification, AutoProcessor, pipeline, type AutomaticSpeechRecognitionPipeline, type Tensor } from '@huggingface/transformers'
import { createProgress } from './progress'
import { stretches, type Segment } from './speakers'

export type Request =
  | { type: 'load'; id: number; repo: string; gpu: boolean; compact?: boolean }
  | { type: 'run'; id: number; audio: Float32Array; language: string }
  | { type: 'voices'; id: number; audio: Float32Array }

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

/** Small models: one finds where voices change, the other says what each voice is like. */
const SEGMENTS = 'onnx-community/pyannote-segmentation-3.0'
const PRINTS = 'onnx-community/wespeaker-voxceleb-resnet34-LM'

async function loadVoices() {
  const options = { device: 'wasm', dtype: 'int8' } as const
  const [split, splitter, print, printer] = await Promise.all([
    AutoProcessor.from_pretrained(SEGMENTS),
    AutoModelForAudioFrameClassification.from_pretrained(SEGMENTS, options),
    AutoProcessor.from_pretrained(PRINTS),
    AutoModel.from_pretrained(PRINTS, options),
  ])
  return { split, splitter, print, printer }
}

let voiceModels: ReturnType<typeof loadVoices> | null = null

/** The stretches of a piece of sound where one voice speaks, each with the print of that voice. */
async function voicesIn(audio: Float32Array) {
  voiceModels ??= loadVoices()
  // A failed download is tried again next time.
  voiceModels.catch(() => (voiceModels = null))
  const { split, splitter, print, printer } = await voiceModels
  const { logits } = await splitter(await split(audio))
  const processor = split as unknown as { post_process_speaker_diarization: (logits: Tensor, samples: number) => Segment[][] }
  const found = []
  for (const { start, end, apart } of stretches(processor.post_process_speaker_diarization(logits, audio.length)[0])) {
    const output = await printer(await print(audio.slice(Math.floor(start * 16_000), Math.ceil(end * 16_000))))
    const [embedding] = Object.values(output) as Tensor[]
    found.push({ start, end, apart, vector: Array.from(embedding.data as Float32Array) })
  }
  return found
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
    if (data.type === 'voices') {
      post({ type: 'done', id: data.id, value: JSON.stringify(await voicesIn(data.audio)) })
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
