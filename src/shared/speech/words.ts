import type { Line, Word } from './session'

/** A pause this long between two words ends a line, as does a sentence or this many words. */
const PAUSE = 1.5
const MOST = 14
/** A very short sentence stays with what follows it. */
const LEAST = 3
/** A word counts as begun a moment early, so the eye is not behind the ear. */
const EARLY = 0.1

const toLine = (words: Word[]): Line => ({ start: words[0].start, end: words[words.length - 1].end, text: words.map((w) => w.text).join(' '), words })

export function intoLines(words: Word[]): Line[] {
  const lines: Line[] = []
  let gathered: Word[] = []
  words.forEach((word, i) => {
    gathered.push(word)
    const next = words[i + 1]
    const ended = gathered.length >= LEAST && /[.!?…]$/.test(word.text)
    if (!next || ended || gathered.length >= MOST || next.start - word.end > PAUSE) {
      lines.push(toLine(gathered))
      gathered = []
    }
  })
  return lines
}

export const shift = <T extends Line>(line: T, by: number): T => ({
  ...line,
  start: line.start + by,
  end: line.end + by,
  ...(line.words && { words: line.words.map((w) => ({ ...w, start: w.start + by, end: w.end + by })) }),
})

/** The line and the word of it being said at `now`; -1 where there is none. */
export function currentWord(lines: Line[], now: number): [line: number, word: number] {
  const line = lines.findLastIndex((l) => l.start <= now + EARLY)
  if (line < 0) return [-1, -1]
  return [line, lines[line].words?.findLastIndex((w) => w.start <= now + EARLY) ?? -1]
}
