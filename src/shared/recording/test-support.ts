/** Silent MP3 frames (MPEG-1 layer III, 128 kbit/s, 44.1 kHz): 417 bytes and 26 ms each. */
export function mp3(seconds: number) {
  const frames = Math.ceil(seconds / (1152 / 44100))
  const out = new Uint8Array(frames * 417)
  for (let i = 0; i < frames; i++) out.set([0xff, 0xfb, 0x90, 0x00], i * 417)
  return out
}

export function fakeCaches() {
  const stores = new Map<string, Map<string, Response>>()
  const open = async (name: string) => {
    const kept = stores.get(name) ?? new Map<string, Response>()
    stores.set(name, kept)
    return {
      put: async (url: string, res: Response) => void kept.set(url, res),
      match: async (url: string) => kept.get(url)?.clone(),
      delete: async (url: string) => kept.delete(url),
      keys: async () => [...kept.keys()].map((url) => ({ url })),
    }
  }
  return { open, match: async () => undefined, stores }
}

/** A response that sends `data` and then, unless `ends`, stays open like a broadcast. */
export function streaming(data: Uint8Array, ends: boolean, signal?: AbortSignal | null) {
  return new Response(
    new ReadableStream({
      start(controller) {
        controller.enqueue(data)
        if (ends) controller.close()
        signal?.addEventListener('abort', () => controller.error(new DOMException('aborted', 'AbortError')))
      },
    }),
  )
}
