import type { ReactNode } from 'react'

const whole = (line: string, word: string, from = 0) => {
  const lower = line.toLowerCase()
  const target = word.toLowerCase()
  for (let at = lower.indexOf(target, from); at >= 0; at = lower.indexOf(target, at + 1)) {
    const edge = /[\p{L}\p{N}]/u
    if (!edge.test(line[at - 1] ?? ' ') && !edge.test(line[at + word.length] ?? ' ')) return at
  }
  return -1
}

/** A text with the first appearance of a word marked, whatever its case. A separable verb (rufe...an) has both its parts marked. */
export function Marked({ line, word }: { line: string; word: string }): ReactNode {
  const [first, second] = word.split('...')
  if (second) {
    const a = whole(line, first)
    const b = a < 0 ? -1 : whole(line, second, a + first.length)
    if (a >= 0 && b >= 0) return <>{line.slice(0, a)}<mark>{line.slice(a, a + first.length)}</mark>{line.slice(a + first.length, b)}<mark>{line.slice(b, b + second.length)}</mark>{line.slice(b + second.length)}</>
  }
  const text = first
  const at = text ? line.toLowerCase().indexOf(text.toLowerCase()) : -1
  if (at < 0) return line
  return <>{line.slice(0, at)}<mark>{line.slice(at, at + text.length)}</mark>{line.slice(at + text.length)}</>
}
