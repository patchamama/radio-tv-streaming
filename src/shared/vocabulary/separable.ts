/** Between the two parts of a separable verb: rufe...an. */
export const SEP = '...'

/** The particles that German verbs separate: they stand at the end of the clause, far from the verb. */
const PARTICLES = new Set([
  'ab', 'an', 'auf', 'aus', 'bei', 'ein', 'fest', 'fort', 'her', 'hin', 'los', 'mit', 'nach', 'vor', 'weg', 'zu', 'zurück', 'zusammen', 'um', 'weiter', 'wieder', 'statt', 'teil', 'frei', 'bereit', 'dar', 'empor', 'entgegen', 'entlang', 'hoch', 'nieder', 'vorbei', 'vorüber', 'zurecht', 'zuvor', 'voraus', 'heraus', 'herein', 'herunter', 'herüber', 'hinaus', 'hinein', 'hinunter', 'hinüber', 'hervor', 'heran', 'herum', 'umher', 'auseinander', 'aneinander', 'miteinander', 'durch', 'über', 'rück', 'zusammen', 'vorher', 'nebenher', 'dabei', 'dazu', 'davon', 'daran', 'darauf', 'dran', 'rauf', 'raus', 'rein', 'runter', 'rüber', 'rum',
])

const bare = (s: string) => s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')

/** The word as it is said or translated: its two parts together, as one says "rufe an". */
export const spokenForm = (word: string) => word.split(SEP).join(' ')

/** The part that is heard first: where the sound of a word begins. */
export const firstPart = (word: string) => word.split(SEP)[0]

/**
 * A verb heard in its first part, with its particle later in the same clause, is one word in two pieces: "rufe" in "Ich rufe dich morgen an" is "rufe...an".
 * Only German, only a word of its own, only where a finite verb stands (first to third place of its clause) and the clause ends in a particle.
 * Anything else comes back as it was.
 */
export function joinSeparable(word: string, line: string, lang: string): string {
  if (lang !== 'de' || !word || /\s/.test(word) || word.includes(SEP)) return word
  const found = new RegExp(`(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').exec(line)
  if (!found) return word
  const before = line.slice(0, found.index)
  const after = line.slice(found.index + found[0].length)
  const clauseBefore = before.split(/[.,;:!?…]/).at(-1) ?? ''
  const clauseAfter = after.split(/[.,;:!?…]/)[0]
  const tokensBefore = clauseBefore.split(/\s+/).filter(Boolean)
  const tokensAfter = clauseAfter.split(/\s+/).filter(Boolean)
  // A capital in the middle of a clause is a noun, not a verb.
  if (tokensBefore.length > 0 && /^\p{Lu}/u.test(word)) return word
  if (tokensBefore.length > 2 || tokensAfter.length === 0) return word
  // The particle ends the clause, or the sentence when other clauses come in between.
  const sentence = after.split(/[.!?…]/)[0].split(/\s+/).filter(Boolean)
  const last = [tokensAfter.at(-1), sentence.at(-1)].map((t) => bare(t ?? '').toLowerCase()).find((t) => PARTICLES.has(t))
  if (!last || PARTICLES.has(word.toLowerCase())) return word
  return `${word}${SEP}${last}`
}
