import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Collection, Stamped } from '../library/merge'
import type { Card } from '../llm/card'
import type { Word } from '../speech/session'
import { removeClip } from './clips'
import { joinSeparable } from './separable'
import { cleanWord, targetOf, type Pair } from './words'

export interface Entry extends Stamped {
  word: string
  /** Language it was heard in, and the one it is translated into. */
  lang: string
  into: string
  translation?: string
  state: 'waiting' | 'done' | 'failed'
  /** The sentence it was said in. */
  line: string
  lineTranslation?: string
  /** What an outside language model adds to the card. */
  details?: Pick<Card, 'frequent' | 'english' | 'examples'>
  /** Why that model could not be asked: "locked" for a locked vault. */
  problem?: string
  /** The sound of the sentence, kept in this browser; times count from its start. */
  clip?: { type: string; text: string; words?: Word[] }
  /** Known already: it is no longer asked in practice. */
  known?: boolean
  /** Marked to come back to: it can be listed and practised on its own. */
  favorite?: boolean
  /** Names of the categories it belongs to. */
  categories?: string[]
  /** Its translation into English, when neither language of the pair is English. */
  english?: string
  /** Seconds into its source where the sentence begins. */
  start?: number
  source: { title: string; channel?: string; url?: string }
  at: number
}

export type Found = Pick<Entry, 'word' | 'lang' | 'line' | 'start' | 'source'>

interface State {
  words: Collection<Entry>
  /** The two languages translated between. */
  pair: Pair
  /** Reviewing hides what a word means until its card is chosen; learning shows every card unfolded. */
  study: 'review' | 'learn'
  /** Names of the categories made, also those no word belongs to yet. */
  categories: string[]
  addCategory: (name: string) => void
  /** Puts the words in a category, or takes them out of it. */
  assign: (ids: string[], category: string, on: boolean) => void
  setKnown: (ids: string[], known: boolean) => void
  setFavorite: (ids: string[], favorite: boolean) => void
  removeMany: (ids: string[]) => void
  /** Keeps a word; heard again, its newer sentence is kept. Answers its id, or null for no word. */
  add: (found: Found) => string | null
  change: (id: string, patch: Partial<Entry>) => void
  remove: (id: string) => void
}

export const useVocabulary = create<State>()(
  persist(
    (set, get) => ({
      words: {},
      pair: ['de', 'es'],
      study: 'review',
      categories: [],
      addCategory: (name) => {
        const clean = name.replace(/\s+/g, ' ').trim().slice(0, 40)
        if (clean && !get().categories.some((c) => c.toLowerCase() === clean.toLowerCase())) set({ categories: [...get().categories, clean] })
      },
      assign: (ids, category, on) => {
        const now = Date.now()
        const words = { ...get().words }
        for (const id of ids) {
          const e = words[id]
          if (!e || e.deleted) continue
          const have = e.categories ?? []
          const next = on ? (have.includes(category) ? have : [...have, category]) : have.filter((c) => c !== category)
          if (next.length !== have.length) words[id] = { ...e, categories: next.length ? next : undefined, updatedAt: now }
        }
        set({ words })
      },
      setKnown: (ids, known) => {
        const now = Date.now()
        const words = { ...get().words }
        for (const id of ids) if (words[id] && !words[id].deleted && !!words[id].known !== known) words[id] = { ...words[id], known: known || undefined, updatedAt: now }
        set({ words })
      },
      setFavorite: (ids, favorite) => {
        const now = Date.now()
        const words = { ...get().words }
        for (const id of ids) if (words[id] && !words[id].deleted && !!words[id].favorite !== favorite) words[id] = { ...words[id], favorite: favorite || undefined, updatedAt: now }
        set({ words })
      },
      removeMany: (ids) => ids.forEach((id) => get().remove(id)),
      add: (found) => {
        const clean = cleanWord(found.word)
        if (!clean) return null
        // A verb heard in its first part with its particle later is kept as the two: rufe...an.
        const word = joinSeparable(clean, found.line, found.lang)
        const into = targetOf(found.lang, get().pair)
        const id = `${found.lang}:${into}:${word.toLowerCase()}`
        const kept = get().words[id]
        const same = kept && !kept.deleted
        const entry: Entry = {
          ...(same ? kept : { id, word, lang: found.lang, into, state: 'waiting' as const, at: Date.now() }),
          line: found.line,
          start: found.start,
          source: found.source,
          ...(same && kept.line !== found.line && { lineTranslation: undefined, clip: undefined, details: undefined, problem: undefined, state: 'waiting' as const }),
          updatedAt: Date.now(),
        }
        set({ words: { ...get().words, [id]: entry } })
        return id
      },
      change: (id, patch) => {
        const kept = get().words[id]
        if (kept) set({ words: { ...get().words, [id]: { ...kept, ...patch, updatedAt: Date.now() } } })
      },
      remove: (id) => {
        get().change(id, { deleted: true, clip: undefined })
        void removeClip(id).catch(() => {})
      },
    }),
    { name: 'rg-vocabulary' },
  ),
)

/** While on, touching a word of a transcript keeps it. It starts on: that is what vocabulary is for. */
export const usePicking = create<{ on: boolean }>(() => ({ on: true }))
