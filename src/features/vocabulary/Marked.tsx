import type { ReactNode } from 'react'

/** A text with the first appearance of a word marked, whatever its case. */
export function Marked({ line, word }: { line: string; word: string }): ReactNode {
  const at = word ? line.toLowerCase().indexOf(word.toLowerCase()) : -1
  if (at < 0) return line
  return <>{line.slice(0, at)}<mark>{line.slice(at, at + word.length)}</mark>{line.slice(at + word.length)}</>
}
