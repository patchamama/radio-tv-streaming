import type { Entry } from './store'

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** The words that can be asked: with a meaning, not known yet unless wanted, in the category if one is chosen. */
export function askable(words: Entry[], { known = false, category = '', sound = false, favorite = false }: { known?: boolean; category?: string; sound?: boolean; favorite?: boolean } = {}) {
  return words.filter((e) => !e.deleted && !!e.translation && (known || !e.known) && (!category || e.categories?.includes(category)) && (!favorite || !!e.favorite) && (!sound || !!e.clip))
}

/** The right meaning among up to `count` of them, the others taken from other words into the same language. */
export function meaningsFor(entry: Entry, pool: Entry[], count = 5, random: () => number = Math.random): string[] {
  const right = entry.translation ?? ''
  const wrong: string[] = []
  for (const other of [...pool].sort(() => random() - 0.5)) {
    const text = other.translation ?? ''
    if (other.id === entry.id || other.into !== entry.into || !text || same(text, right) || wrong.some((w) => same(w, text))) continue
    wrong.push(text)
    if (wrong.length === count - 1) break
  }
  return [right, ...wrong].sort(() => random() - 0.5)
}

/** Position of the word in the words of a sound, or -1. */
export function indexOfWord(words: { text: string }[] | undefined, word: string) {
  const bare = (s: string) => s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLowerCase()
  // Of a separable verb (rufe...an) the first part is what is heard first.
  return (words ?? []).findIndex((w) => bare(w.text) === bare(word.split('...')[0]))
}

/** Which of the two marks a sound has just gone past: the start of a word, its end, or both. */
export function crossed(before: number, now: number, start: number, end: number): ('start' | 'end')[] {
  const out: ('start' | 'end')[] = []
  if (before < start && now >= start) out.push('start')
  if (before < end && now >= end) out.push('end')
  return out
}
