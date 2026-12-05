interface Said {
  end: number
  text: string
}

/** What a line says, whatever its capitals and punctuation. */
const said = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() || text.trim()

/** Adds a line to a transcript. The same one as the last only makes that one last longer. */
export function addLine<T extends Said>(lines: T[], line: T): T[] {
  const last = lines.at(-1)
  if (!last || said(last.text) !== said(line.text)) return [...lines, line]
  return [...lines.slice(0, -1), { ...last, end: Math.max(last.end, line.end) }]
}

/** A transcript with each run of equal lines written once. */
export const withoutRepeats = <T extends Said>(lines: T[]): T[] => lines.reduce<T[]>(addLine, [])
