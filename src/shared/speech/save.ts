import { formatTime } from '../format'
import { saveFile } from '../save-file'
import type { Line } from './session'

/** Hands over a transcript as a text file. The mark at its start tells any program it is UTF-8. */
export function saveText(title: string, lines: Line[]) {
  const text = lines.map((l) => `[${formatTime(l.start)}] ${l.text}${l.translation ? `\n    ${l.translation}` : ''}`).join('\n')
  saveFile('transcript.txt', new Blob([`\uFEFF${title}\n\n${text}\n`], { type: 'text/plain;charset=utf-8' }))
}
