import { MODELS, type ModelId } from '../models'

/** A piece that takes this share of its own length to be written leaves no room: sound waits or text is late. */
const SLOW = 0.8
/** This many slow pieces among the last ones are too many. */
const TOO_MANY = 3
const LAST = 5

/** Watches how long each piece takes; answers true when the model cannot keep up. */
export function createWatch() {
  let warm = false
  let recent: boolean[] = []
  return (took: number, seconds: number): boolean => {
    // The first piece also pays for getting the model going.
    if (!warm) {
      warm = true
      return false
    }
    recent = [...recent, took > seconds * SLOW].slice(-LAST)
    if (recent.filter(Boolean).length < TOO_MANY) return false
    recent = []
    warm = false
    return true
  }
}

const ORDER = Object.keys(MODELS) as ModelId[]

export const smallerModel = (id: ModelId): ModelId | null => ORDER[ORDER.indexOf(id) - 1] ?? null
