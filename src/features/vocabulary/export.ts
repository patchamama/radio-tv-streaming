import type { Entry } from '../../shared/vocabulary/store'

const field = (value: string) => {
  // Spreadsheets run what begins like a formula.
  const safe = /^[=+\-@\t]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export const toCsv = (entries: Entry[]) =>
  [
    'word,language,translation,into,sentence,sentence translation,source,date',
    ...entries.map((e) => [e.word, e.lang, e.translation ?? '', e.into, e.line, e.lineTranslation ?? '', e.source.title, new Date(e.at).toISOString().slice(0, 10)].map(field).join(',')),
  ].join('\r\n')
