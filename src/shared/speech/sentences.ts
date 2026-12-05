/** Words whose period does not end a sentence, in German, English, Spanish and Portuguese. */
const SHORT = new Set(['dr', 'prof', 'hr', 'fr', 'nr', 'st', 'ca', 'bzw', 'usw', 'ggf', 'vgl', 'mr', 'mrs', 'ms', 'vs', 'etc', 'sr', 'sra', 'srta', 'dra', 'ud', 'uds', 'av', 'jr'])

/** The period of a number ("am 3. Oktober"), of a single letter ("z. B.") or of a usual short form. */
const goesOn = (part: string) => {
  const word = /(\S+)\.$/.exec(part)?.[1]?.toLowerCase()
  return !!word && (/^\d{1,2}$/.test(word) || /^\p{L}$/u.test(word) || /^(\p{L}\.)+\p{L}$/u.test(word) || SHORT.has(word))
}

/** A text cut into its sentences. */
export function sentences(text: string): string[] {
  const out: string[] = []
  for (const part of text.trim().split(/(?<=[.!?…]["»“”')\]]?)\s+(?=["„«“¿¡(]?[\p{Lu}\d¿¡])/u)) {
    if (!part) continue
    if (out.length && goesOn(out[out.length - 1])) out[out.length - 1] += ` ${part}`
    else out.push(part)
  }
  return out
}
