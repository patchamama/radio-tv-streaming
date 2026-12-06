import type { Entry } from './store'

type Loose = Record<string, unknown>

const text = (v: unknown) => typeof v === 'string'
const maybe = (v: unknown) => v === undefined || text(v)
const object = (v: unknown): v is Loose => !!v && typeof v === 'object' && !Array.isArray(v)
const all = (v: unknown, one: (item: unknown) => boolean) => Array.isArray(v) && v.every(one)
const pair = (v: unknown) => object(v) && text(v.text) && text(v.translation)
const word = (v: unknown) => object(v) && text(v.text) && typeof v.start === 'number' && typeof v.end === 'number'

const details = (v: unknown) => v === undefined || (object(v) && text(v.english) && all(v.frequent, text) && all(v.examples, pair))
const clip = (v: unknown) => v === undefined || (object(v) && /^audio\/(mpeg|aac|mp4|wav)$/.test(String(v.type)) && text(v.text) && (v.words === undefined || all(v.words, word)))

/** Words read from a repository are untrusted: only what has the whole shape of one is taken. */
export function isEntry(v: unknown): v is Entry {
  if (!object(v) || !text(v.id) || typeof v.updatedAt !== 'number') return false
  const source = v.source
  if (!object(source) || !text(source.title) || !maybe(source.channel)) return false
  if (source.url !== undefined && !(typeof source.url === 'string' && /^https?:\/\//i.test(source.url))) return false
  return (
    [v.word, v.lang, v.into, v.line].every(text) && [v.translation, v.lineTranslation, v.problem, v.english].every(maybe) && (v.known === undefined || typeof v.known === 'boolean') && (v.favorite === undefined || typeof v.favorite === 'boolean') && (v.categories === undefined || all(v.categories, text)) &&
    ['waiting', 'done', 'failed'].includes(String(v.state)) && typeof v.at === 'number' && details(v.details) && clip(v.clip)
  )
}
