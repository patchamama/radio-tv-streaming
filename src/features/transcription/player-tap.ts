import { createSplitter, resample } from './pcm'
import type { Chunk } from './session'

const RATE = 16_000
const BACKLOG = 4
const SILENCE_LIMIT = 12

type Capturable = HTMLMediaElement & { captureStream?: () => MediaStream; mozCaptureStream?: () => MediaStream }

export class TapError extends Error {}

// A media element can only ever be connected to one MediaElementSource.
const elementSources = new WeakMap<HTMLMediaElement, { context: AudioContext; node: MediaElementAudioSourceNode }>()

function connect(element: Capturable): { context: AudioContext; node: AudioNode; release: () => void } {
  // Without CORS the browser hands out silence, and rerouting the element would mute it.
  if (element.dataset.cors !== 'yes') throw new TapError('The player audio cannot be read for this source')
  const capture = element.captureStream ?? element.mozCaptureStream
  if (capture) {
    const tracks = capture.call(element).getAudioTracks()
    if (!tracks.length) throw new TapError('No audio is playing yet')
    const context = new AudioContext()
    const node = context.createMediaStreamSource(new MediaStream(tracks))
    return { context, node, release: () => void context.close() }
  }
  // Safari: reroute the element through Web Audio and keep it audible.
  let source = elementSources.get(element)
  if (!source) {
    const context = new AudioContext()
    source = { context, node: context.createMediaElementSource(element) }
    source.node.connect(context.destination)
    elementSources.set(element, source)
  }
  const { context, node } = source
  return { context, node, release: () => {} }
}

/** Transcribes exactly what the player is producing, so text and sound stay together. */
export async function* playerChunks(element: HTMLMediaElement, signal: AbortSignal): AsyncGenerator<Chunk> {
  const { context, node, release } = connect(element)
  await context.resume()
  const split = createSplitter(context.sampleRate, 4, 9)
  const queue: Chunk[] = []
  let wake: () => void = () => {}
  let silent = 0
  let heard = false
  let started = element.currentTime
  // ScriptProcessor is deprecated but, unlike a worklet, needs no extra module under the CSP.
  const processor = context.createScriptProcessor(4096, 1, 1)
  processor.onaudioprocess = (event) => {
    if (element.paused) return
    const block = new Float32Array(event.inputBuffer.getChannelData(0))
    if (!heard) {
      heard = block.some((v) => v !== 0)
      silent += block.length / context.sampleRate
      if (!heard && silent > SILENCE_LIMIT) wake()
    }
    const segment = split(block)
    if (!segment) return
    const end = element.currentTime
    queue.push({ audio: resample(segment, context.sampleRate, RATE), start: started, end })
    started = end
    // A slow device drops the oldest audio instead of falling further behind.
    if (queue.length > BACKLOG) queue.shift()
    wake()
  }
  const mute = context.createGain()
  mute.gain.value = 0
  node.connect(processor)
  processor.connect(mute).connect(context.destination)
  const onAbort = () => wake()
  signal.addEventListener('abort', onAbort)
  try {
    while (!signal.aborted) {
      const next = queue.shift()
      if (next) yield next
      else if (!heard && silent > SILENCE_LIMIT) throw new TapError('The player only delivers silence')
      else await new Promise<void>((resolve) => (wake = resolve))
    }
  } finally {
    signal.removeEventListener('abort', onAbort)
    processor.onaudioprocess = null
    node.disconnect(processor)
    processor.disconnect()
    release()
  }
}
