import type { Entry } from '../../shared/vocabulary/store'

/** The header and one row of text per word: what the table shows, and the sentence it keeps folded. */
export function tableRows(entries: Entry[]): string[][] {
  return [
    ['word', 'language', 'meaning', 'into', 'english', 'categories', 'known', 'sentence', 'sentence translation'],
    ...entries.map((e) => [e.word, e.lang, e.translation ?? '', e.into, e.english ?? e.details?.english ?? '', (e.categories ?? []).join('; '), e.known ? 'yes' : '', e.line, e.lineTranslation ?? '']),
  ]
}

const field = (value: string, separator: string) => {
  // Spreadsheets run what begins like a formula.
  const safe = /^[=+\-@\t]/.test(value) ? `'${value}` : value
  return safe.includes(separator) || /["\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** Rows as text with the separator: comma for a file, tab for what is pasted into a sheet. */
export const toDelimited = (rows: string[][], separator: string) => rows.map((r) => r.map((v) => field(v, separator)).join(separator)).join('\r\n')
