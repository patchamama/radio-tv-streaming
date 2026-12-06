import { create } from 'zustand'
import { alive } from '../library/store'
import { askCard } from '../llm/card'
import { KEY_PLATFORM, useLlm, type LlmKind } from '../llm/config'
import { useSecrets } from '../secrets'
import { createTranslator } from '../speech/translator'
import { useVocabulary, type Entry } from './store'

/** How far the translation model is while it gets ready. */
export const useTranslating = create<{ percent: number | null }>(() => ({ percent: null }))

const waiting = () => alive(useVocabulary.getState().words).filter((e) => e.state === 'waiting')

/** The key for the chosen service; null while the vault that holds it is locked. A compatible server may need none. */
function keyFor(kind: Exclude<LlmKind, 'off'>) {
  const account = useSecrets.getState().accounts?.find((a) => a.platform === KEY_PLATFORM[kind])
  return account ? account.fields.key : kind === 'compatible' || kind === 'ollama' ? '' : null
}

/** Fills a card with what the outside model says; answers whether it could. */
export async function askModel(id: string): Promise<boolean> {
  const config = useLlm.getState()
  if (config.kind === 'off') return false
  const { change } = useVocabulary.getState()
  const entry = useVocabulary.getState().words[id]
  const key = keyFor(config.kind)
  if (key === null) {
    change(id, { problem: 'locked' })
    return false
  }
  try {
    const { translation, sentence, ...details } = await askCard(config, key, { word: entry.word, line: entry.line, from: entry.lang, to: entry.into })
    change(id, { translation, lineTranslation: sentence || undefined, details, english: details.english || undefined, problem: undefined, state: 'done' })
    return true
  } catch (error) {
    console.warn('The language model could not be asked:', error)
    change(id, { problem: error instanceof Error ? error.message : String(error) })
    return false
  }
}

export type Preview = Pick<Entry, 'translation' | 'lineTranslation' | 'details' | 'problem'>

/** What a word not yet saved would carry: asked of the outside model, else translated on the device. */
export async function preview(word: string, line: string, from: string, into: string): Promise<Preview> {
  const config = useLlm.getState()
  let problem: string | undefined
  if (config.kind !== 'off') {
    const key = keyFor(config.kind)
    if (key === null) problem = 'locked'
    else {
      try {
        const { translation, sentence, ...details } = await askCard(config, key, { word, line, from, to: into })
        return { translation, lineTranslation: line === word ? undefined : sentence || undefined, details }
      } catch (error) {
        console.warn('The language model could not be asked:', error)
        problem = error instanceof Error ? error.message : String(error)
      }
    }
  }
  const translator = createTranslator(from, into)
  try {
    await translator.load((percent) => useTranslating.setState({ percent }))
    useTranslating.setState({ percent: null })
    const translation = await translator.translate(word)
    return { translation, lineTranslation: line === word ? undefined : await translator.translate(line), problem }
  } catch (error) {
    console.warn('Translation of vocabulary failed:', error)
    return { problem }
  } finally {
    useTranslating.setState({ percent: null })
    translator.close()
  }
}

async function translateGroup(all: Entry[]) {
  // The outside model goes first; what it cannot do is translated on the device.
  const entries: Entry[] = []
  for (const e of all) if (!(await askModel(e.id))) entries.push(e)
  if (!entries.length) return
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

async function translateAll() {
  for (let next = waiting(); next.length; next = waiting()) {
    const [{ lang, into }] = next
    await translateGroup(next.filter((e) => e.lang === lang && e.into === into))
  }
}

/** Translates every word still waiting, one pair of languages at a time. */
export function translatePending(): Promise<void> {
  // Cleared afterwards, never from inside: with nothing waiting the work ends before it is stored.
  running ??= translateAll().finally(() => {
    running = null
  })
  return running
}

export function retry(id: string) {
  useVocabulary.getState().change(id, { state: 'waiting' })
  return translatePending()
}
