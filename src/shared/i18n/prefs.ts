import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ModelId } from '../models'
import { LANGS, messages, type Lang, type MessageKey } from './messages'

const detected = (): Lang => LANGS.find((l) => navigator.language.startsWith(l)) ?? 'es'

interface Prefs {
  lang: Lang
  model: ModelId
  setLang: (lang: Lang) => void
  setModel: (model: ModelId) => void
}

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({ lang: detected(), model: 'base', setLang: (lang) => set({ lang }), setModel: (model) => set({ model }) }),
    { name: 'rg-prefs' },
  ),
)

export function useT() {
  const lang = usePrefs((s) => s.lang)
  return (key: MessageKey) => messages[lang][key]
}
