import type { ModelId } from '../../shared/models'
import { createEngine } from '../../shared/speech/engine'
import { asHeard } from '../../shared/speech/session'
import { streamChunks } from '../../shared/speech/sources'

/** The sound every model writes down: German news, the same for all of them. */
const SOURCE = 'https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3'
const LANGUAGE = 'de'
const RATE = 16_000
const SECONDS = 20
/** Times faster than the sound a model should be to follow a broadcast with room to spare, or at all. */
export const COMFORTABLE = 2
const ENOUGH = 1.25

export interface Result {
  speed: number
  device: string
  text: string
}

export async function takeSample(signal: AbortSignal): Promise<Float32Array> {
  const sample = new Float32Array(SECONDS * RATE)
  let filled = 0
  for await (const { audio } of streamChunks(SOURCE, 0, signal)) {
    const part = audio.subarray(0, sample.length - filled)
    sample.set(part, filled)
    filled += part.length
    if (filled >= sample.length) break
  }
  if (!filled) throw new Error('No sound')
  return sample.subarray(0, filled)
}

export async function measure(repo: string, sample: Float32Array, onProgress: (percent: number) => void): Promise<Result> {
  const engine = createEngine()
  try {
    const device = await engine.load(repo, onProgress)
    // The first run prepares the model and would count against it.
    await engine.recognize(sample.slice(0, 2 * RATE), LANGUAGE)
    const from = performance.now()
    const { text } = asHeard(await engine.recognize(sample, LANGUAGE))
    const took = Math.max(1, performance.now() - from) / 1000
    return { speed: sample.length / RATE / took, device, text: text.trim() }
  } finally {
    engine.close()
  }
}

export const verdict = (speed: number) => (speed >= COMFORTABLE ? 'testGood' : speed >= ENOUGH ? 'testTight' : 'testSlow')

/** The most capable tested model with room to spare; without one, the fastest. */
export function recommended(results: Partial<Record<ModelId, Result>>, order: ModelId[]): ModelId | null {
  const tested = order.filter((id) => results[id])
  return tested.findLast((id) => results[id]!.speed >= COMFORTABLE) ?? tested.sort((a, b) => results[b]!.speed - results[a]!.speed)[0] ?? null
}
