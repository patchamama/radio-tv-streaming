/** A model is made of this many large files: its encoder and its decoder. */
const PARTS = 2

interface Event {
  file?: string
  loaded?: number
  total?: number
}

/**
 * Turns the progress of each file into one for the whole model. Files arrive at the same time, so
 * their own figures jump up and down; this one only moves forward. Answers null when it did not move.
 */
export function createProgress() {
  const files = new Map<string, { loaded: number; total: number }>()
  let shown = 0
  return ({ file, loaded = 0, total = 0 }: Event): number | null => {
    // The small files tell nothing about how long it still takes.
    if (!file?.includes('.onnx') || !total) return null
    files.set(file, { loaded, total })
    const all = [...files.values()]
    const share = all.reduce((sum, f) => sum + f.loaded, 0) / all.reduce((sum, f) => sum + f.total, 0)
    // While a part has not been heard of, it counts as not started.
    const percent = Math.floor(share * Math.min(1, all.length / PARTS) * 100)
    if (percent <= shown) return null
    shown = percent
    return percent
  }
}
