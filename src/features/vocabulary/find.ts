import { getLines } from '../../shared/recording/files'
import { useRecordings, type Recording } from '../../shared/recording/store'
import type { Line } from '../../shared/speech/session'

export interface Found {
  recording: Recording
  line: Line
}

/** The sentences of the saved transcripts of a language where a word is said, newest recording first. */
export async function findInTranscripts(word: string, lang: string): Promise<Found[]> {
  const said = new RegExp(`(?<![\\p{L}\\p{N}])${word.normalize().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu')
  const { items, lines } = useRecordings.getState()
  const found: Found[] = []
  for (const recording of Object.values(items).filter((r) => r.language === lang).sort((a, b) => b.at - a.at)) {
    const all = lines[recording.id] ?? (await getLines(recording.id).catch(() => []))
    for (const line of all) if (said.test(line.text.normalize())) found.push({ recording, line })
  }
  return found
}
