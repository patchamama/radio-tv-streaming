import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ModelId } from '../models'
import type { PlayerPosition } from '../player/layout'
import type { Mode, Palette } from '../theme'
import { LANGS, messages, type Lang, type MessageKey } from './messages'

const detected = (): Lang => LANGS.find((l) => navigator.language.startsWith(l)) ?? 'es'

export const DISPLAYS = ['both', 'text', 'icons'] as const
export type Display = (typeof DISPLAYS)[number]

interface Prefs {
  lang: Lang
  model: ModelId
  display: Display
  playerPosition: PlayerPosition
  setPlayerPosition: (playerPosition: PlayerPosition) => void
  setDisplay: (display: Display) => void
  palette: Palette
  mode: Mode
  setTheme: (theme: { palette?: Palette; mode?: Mode }) => void
  setLang: (lang: Lang) => void
  setModel: (model: ModelId) => void
}

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({ lang: detected(), model: 'base', display: 'both', playerPosition: 'right', setPlayerPosition: (playerPosition) => set({ playerPosition }), setDisplay: (display) => set({ display }), palette: 'ocean', mode: 'system', setTheme: (theme) => set(theme), setLang: (lang) => set({ lang }), setModel: (model) => set({ model }) }),
    { name: 'rg-prefs' },
  ),
)

export function useT() {
  const lang = usePrefs((s) => s.lang)
  return (key: MessageKey) => messages[lang][key]
}
