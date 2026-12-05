import { useEffect, useState } from 'react'
import type { Line } from './session'
import { currentWord } from './words'

const LOOK = 80

/** Follows the voice through the lines: `read` answers the second being heard, or null when it is not known. */
export function useSpoken(lines: Line[], read: (() => number | null) | null): [line: number, word: number] | null {
  const [at, setAt] = useState('')
  useEffect(() => {
    if (!read) return
    const look = () => {
      const now = read()
      setAt(now === null ? '' : currentWord(lines, now).join(' '))
    }
    look()
    const timer = setInterval(look, LOOK)
    return () => clearInterval(timer)
  }, [lines, read])
  if (!read || !at) return null
  const [line, word] = at.split(' ').map(Number)
  return [line, word]
}
