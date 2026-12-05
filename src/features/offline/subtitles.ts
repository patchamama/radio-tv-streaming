import type { Line } from '../../shared/speech/session'

/** The colour VLC and other players give the word being said. */
const COLOUR = '#ffd400'
/** How long a line without a length of its own stays. */
const MOMENT = 2

const stamp = (seconds: number) => {
  const ms = Math.round(seconds * 1000)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${two(Math.floor(ms / 3_600_000))}:${two(Math.floor(ms / 60_000) % 60)}:${two(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`
}

/** Spoken text must not be taken for the marks of the subtitle format. */
const plain = (text: string) => text.replace(/</g, '‹').replace(/>/g, '›').replace(/\s+/g, ' ').trim()

const until = (lines: Line[], i: number) => {
  const { start, end } = lines[i]
  const own = end > start ? end : start + MOMENT
  const next = lines[i + 1]?.start
  return next !== undefined && next > start ? Math.min(own, next) : own
}

interface Entry {
  start: number
  end: number
  text: string
}

const write = (entries: Entry[]) => entries.map((e, i) => `${i + 1}\n${stamp(e.start)} --> ${stamp(e.end)}\n${e.text}\n`).join('\n')

const under = (line: Line) => (line.translation ? `\n<i>${plain(line.translation)}</i>` : '')

export const srt = (lines: Line[]) => write(lines.map((l, i) => ({ start: l.start, end: until(lines, i), text: plain(l.text) + under(l) })))

/** One entry for every word, the whole line with that word coloured: players need nothing more for it. */
export const highlightSrt = (lines: Line[]) =>
  write(
    lines.flatMap((l, i) => {
      const end = until(lines, i)
      const words = l.words
      if (!words?.length) return [{ start: l.start, end, text: plain(l.text) + under(l) }]
      return words.map((word, n) => ({
        start: word.start,
        end: Math.max(word.start + 0.05, words[n + 1]?.start ?? end),
        text: words.map((w, m) => (m === n ? `<font color="${COLOUR}"><b>${plain(w.text)}</b></font>` : plain(w.text))).join(' ') + under(l),
      }))
    }),
  )

export function fileName(title: string, at: number) {
  const d = new Date(at)
  const two = (n: number) => String(n).padStart(2, '0')
  const safe = title.replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
  return `${safe || 'recording'} ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}`
}

export const soundExtension = (type: string) => (/aac/.test(type) ? 'aac' : /mp4|m4a/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : /webm/.test(type) ? 'webm' : 'mp3')
