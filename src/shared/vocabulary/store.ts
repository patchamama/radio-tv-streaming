import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Collection, Stamped } from '../library/merge'
import type { Card } from '../llm/card'
import type { Word } from '../speech/session'
import { removeClip } from './clips'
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
      add: (found) => {
        const word = cleanWord(found.word)
        if (!word) return null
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
