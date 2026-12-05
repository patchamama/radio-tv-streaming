export interface Step {
  repo: string
  /** What a model for several languages needs in front of the text, to know which one is wanted. */
  prefix?: string
}

const model = (pair: string) => `Xenova/opus-mt-${pair}`
const DIRECT = ['de-en', 'de-es', 'en-de', 'en-es', 'es-de', 'es-en']

/** From one language into English, and from English into another. */
const intoEnglish: Record<string, Step> = { de: { repo: model('de-en') }, es: { repo: model('es-en') }, pt: { repo: model('ROMANCE-en') } }
const fromEnglish: Record<string, Step> = { de: { repo: model('en-de') }, es: { repo: model('en-es') }, pt: { repo: model('en-ROMANCE'), prefix: '>>pt<< ' } }

/** The models a text goes through: one where there is a direct one, else two with English in between. */
export function route(from: string, to: string): Step[] {
  if (from === to) return []
  if (DIRECT.includes(`${from}-${to}`)) return [{ repo: model(`${from}-${to}`) }]
  if (to === 'en') return intoEnglish[from] ? [intoEnglish[from]] : []
  if (from === 'en') return fromEnglish[to] ? [fromEnglish[to]] : []
  return intoEnglish[from] && fromEnglish[to] ? [intoEnglish[from], fromEnglish[to]] : []
}
