import type { Line } from '../../shared/speech/session'
import { stopWords } from './stop-words'

export interface WordCount {
  /** As most often written. */
  word: string
  key: string
  count: number
  /** The lines it is said in. */
  lines: number[]
}

export const WORD = /\p{L}+(?:['’-]\p{L}+)*/gu

export const keyOf = (word: string) => word.toLocaleLowerCase().replace(/’/g, "'")

/** The words of a transcript that tell what it is about, those said most first. */
export function countWords(lines: Line[], language: string): WordCount[] {
  const skip = stopWords(language)
  const found = new Map<string, { forms: Map<string, number>; lines: number[]; count: number }>()
  lines.forEach((line, at) => {
    for (const [word] of line.text.matchAll(WORD)) {
      const key = keyOf(word)
      if (key.length < 2 || skip.has(key) || skip.has(key.replace(/'/g, ''))) continue
      const kept = found.get(key) ?? { forms: new Map<string, number>(), lines: [], count: 0 }
      kept.count++
      kept.forms.set(word, (kept.forms.get(word) ?? 0) + 1)
      if (kept.lines.at(-1) !== at) kept.lines.push(at)
      found.set(key, kept)
    }
  })
  return [...found]
    .map(([key, w]) => ({ key, word: [...w.forms].sort((a, b) => b[1] - a[1])[0][0], count: w.count, lines: w.lines }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
}
