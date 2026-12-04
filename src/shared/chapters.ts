import type { Chapter } from './types'

const TIME = /(?:^|[\s([])((?:\d{1,2}:)?\d{1,2}:[0-5]\d)(?=$|[\s)\]\-–—|:.,])/
const EDGES = /^[\s\-–—|:.,•*()[\]]+|[\s\-–—|:•*([]+$/g

const seconds = (time: string) => time.split(':').reduce((total, part) => total * 60 + Number(part), 0)

/** The index that a video description writes as one time and its title per line. */
export function chaptersOf(description: string): Chapter[] {
  const found = new Map<number, string>()
  for (const line of description.split(/\r?\n/)) {
    const match = TIME.exec(line)
    if (!match) continue
    // An index line starts or ends with its time; a time inside a sentence is not one.
    const before = line.slice(0, match.index + match[0].indexOf(match[1])).replace(EDGES, '')
    const after = line.slice(match.index + match[0].length).replace(EDGES, '')
    if (before && after) continue
    // Some lists end each entry with its length.
    const title = (after || before).replace(/\s*\((?:\d{1,2}:)?\d{1,2}:\d{2}\)?$/, '').trim()
    const time = seconds(match[1])
    if (title && !found.has(time)) found.set(time, title.slice(0, 120))
  }
  // A single time is a mention, not an index.
  if (found.size < 2) return []
  return [...found].sort(([a], [b]) => a - b).slice(0, 200).map(([time, title]) => ({ time, title }))
}
