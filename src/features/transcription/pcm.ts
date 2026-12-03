export function resample(input: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return input
  const out = new Float32Array(Math.round((input.length * to) / from))
  const step = from / to
  for (let i = 0; i < out.length; i++) {
    // Average the covered input samples: a cheap low-pass when downsampling.
    const start = Math.floor(i * step)
    const end = Math.min(input.length, Math.max(start + 1, Math.floor((i + 1) * step)))
    let sum = 0
    for (let j = start; j < end; j++) sum += input[j]
    out[i] = sum / (end - start)
  }
  return out
}

/** Collects live samples and returns a segment at the first pause after `min` seconds, or at `max`. */
export function createSplitter(rate: number, min: number, max: number) {
  let parts: Float32Array[] = []
  let length = 0
  return (block: Float32Array): Float32Array | null => {
    parts.push(block)
    length += block.length
    const quiet = block.every((v) => Math.abs(v) < 0.02)
    if (length < max * rate && !(quiet && length >= min * rate)) return null
    const out = new Float32Array(length)
    let at = 0
    for (const p of parts) {
      out.set(p, at)
      at += p.length
    }
    parts = []
    length = 0
    return out
  }
}
