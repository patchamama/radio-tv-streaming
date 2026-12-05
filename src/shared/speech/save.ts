import { formatTime } from '../format'
import { saveFile } from '../save-file'
import type { Line } from './session'
import { usePrefs } from '../i18n/prefs'
import { voicesBefore } from './speakers'

/** Hands over a transcript as a text file. The mark at its start tells any program it is UTF-8. */
export function saveText(title: string, lines: Line[]) {
  const before = usePrefs.getState().speakers ? voicesBefore(lines) : null
  /** In a dialogue each change of voice starts a line of its own with a dash. */
  const said = (l: Line, i: number) => {
    if (!before || !l.words?.length) return l.text
    let last = before.before[i]
    return l.words.map((w, n) => {
      const turn = w.speaker !== undefined && w.speaker !== last
      last = w.speaker ?? last
      return `${n ? (turn ? '\n    ' : ' ') : ''}${turn ? '– ' : ''}${w.text}`
    }).join('')
  }
  const text = lines.map((l, i) => `[${formatTime(l.start)}] ${said(l, i)}${l.translation ? `\n    ${l.translation}` : ''}`).join('\n')
  saveFile('transcript.txt', new Blob([`\uFEFF${title}\n\n${text}\n`], { type: 'text/plain;charset=utf-8' }))
}
