import type { ModelId } from '../../shared/models'
import { COMFORTABLE, type Result } from './model-test'

/** A quicker model is preferred when its text is at most this much less alike. */
const HARDLY = 0.03

const words = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/** How alike `text` is to `reference`, from 0 to 1: one minus the share of words to put right. */
export function likeness(reference: string, text: string): number {
  const a = words(reference)
  const b = words(text)
  if (!a.length) return b.length ? 0 : 1
  let row = b.map((_, i) => i + 1)
  a.forEach((word, i) => {
    let diagonal = i
    let left = i + 1
    row = row.map((above, j) => {
      const here = Math.min(above + 1, left + 1, diagonal + (word === b[j] ? 0 : 1))
      diagonal = above
      left = here
      return here
    })
  })
  const wrong = b.length ? row[b.length - 1] : a.length
  return Math.max(0, 1 - wrong / a.length)
}

/** Each text against that of the largest model tried: there is no written original of a broadcast. */
export function qualities(results: Partial<Record<ModelId, Result>>, order: ModelId[]): Partial<Record<ModelId, number>> {
  const reference = order.findLast((id) => results[id])
  if (!reference) return {}
  return Object.fromEntries(order.filter((id) => results[id]).map((id) => [id, likeness(results[reference]!.text, results[id]!.text)]))
}

/** The model to use here: the best text among those with room to spare; without one, the fastest. */
export function choose(results: Partial<Record<ModelId, Result>>, order: ModelId[]): ModelId | null {
  const tried = order.filter((id) => results[id])
  const quick = tried.filter((id) => results[id]!.speed >= COMFORTABLE)
  if (!quick.length) return [...tried].sort((a, b) => results[b]!.speed - results[a]!.speed)[0] ?? null
  const quality = qualities(results, order)
  const best = Math.max(...quick.map((id) => quality[id]!))
  return quick.find((id) => quality[id]! >= best - HARDLY)!
}
