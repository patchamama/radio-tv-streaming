import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { LANGS, messages, type Lang, type MessageKey } from './messages'

const detected = (): Lang => LANGS.find((l) => navigator.language.startsWith(l)) ?? 'es'

export const usePrefs = create<{ lang: Lang; setLang: (lang: Lang) => void }>()(
  persist((set) => ({ lang: detected(), setLang: (lang) => set({ lang }) }), { name: 'rg-prefs' }),
)

export function useT() {
  const lang = usePrefs((s) => s.lang)
  return (key: MessageKey) => messages[lang][key]
}
