import { create } from 'zustand'
import { alive } from '../library/store'
import { createTranslator } from '../speech/translator'
import { useVocabulary, type Entry } from './store'

/** How far the translation model is while it gets ready. */
export const useTranslating = create<{ percent: number | null }>(() => ({ percent: null }))

const waiting = () => alive(useVocabulary.getState().words).filter((e) => e.state === 'waiting')

async function translateGroup(entries: Entry[]) {
  const [{ lang, into }] = entries
  const { change } = useVocabulary.getState()
  const translator = createTranslator(lang, into)
  try {
    await translator.load((percent) => useTranslating.setState({ percent }))
    useTranslating.setState({ percent: null })
    for (const e of entries) {
      const translation = await translator.translate(e.word)
      const lineTranslation = e.line && e.line !== e.word ? await translator.translate(e.line) : undefined
      // A translation corrected by hand meanwhile is not written over.
      const now = useVocabulary.getState().words[e.id]
      change(e.id, { translation: now.translation && now.translation !== e.translation ? now.translation : translation, lineTranslation, state: 'done' })
    }
  } catch (error) {
    console.warn('Translation of vocabulary failed:', error)
    for (const e of entries) if (useVocabulary.getState().words[e.id].state === 'waiting') change(e.id, { state: 'failed' })
  } finally {
    useTranslating.setState({ percent: null })
    translator.close()
  }
}

let running: Promise<void> | null = null

/** Translates every word still waiting, one pair of languages at a time. */
export function translatePending(): Promise<void> {
  running ??= (async () => {
    try {
      for (let next = waiting(); next.length; next = waiting()) {
        const [{ lang, into }] = next
        await translateGroup(next.filter((e) => e.lang === lang && e.into === into))
      }
    } finally {
      running = null
    }
  })()
  return running
}

export function retry(id: string) {
  useVocabulary.getState().change(id, { state: 'waiting' })
  return translatePending()
}
