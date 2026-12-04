import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ModelId } from '../models'
import type { PlayerPosition } from '../player/layout'
import type { Mode, Palette } from '../theme'
import type { Edition } from '../types'
import { LANGS, messages, type Lang, type MessageKey } from './messages'

const detected = (): Lang => LANGS.find((l) => navigator.language.startsWith(l)) ?? 'es'

/** `auto` shows only icons on phones and icons with text on larger screens. */
export const DISPLAYS = ['auto', 'both', 'text', 'icons'] as const
export type Display = (typeof DISPLAYS)[number]

export const TICKER_SPEEDS = ['slow', 'normal', 'fast'] as const
export type TickerSpeed = (typeof TICKER_SPEEDS)[number]

interface Prefs {
  /** Moving headlines under the player. */
  ticker: boolean
  tickerSpeed: TickerSpeed
  lang: Lang
  model: ModelId
  display: Display
  playerPosition: PlayerPosition
  /** Language of the sources shown; empty for all of them. */
  edition: Edition | ''
  /** The header menu wraps over several lines; folded, it is one sliding line. */
  menuExpanded: boolean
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
    (set) => ({ lang: detected(), model: 'base', display: 'auto', playerPosition: 'right', edition: 'de', menuExpanded: true, ticker: true, tickerSpeed: 'normal', setPlayerPosition: (playerPosition) => set({ playerPosition }), setDisplay: (display) => set({ display }), palette: 'grape', mode: 'system', setTheme: (theme) => set(theme), setLang: (lang) => set({ lang }), setModel: (model) => set({ model }) }),
    {
      name: 'rg-prefs',
      version: 2,
      // Former defaults move to the current ones; anything the user chose differently stays.
      migrate: (stored, version) => {
        const prefs = { ...(stored as Prefs) }
        if (version < 1 && prefs.display === 'both') prefs.display = 'auto'
        if (prefs.palette === 'ocean') prefs.palette = 'grape'
        return prefs
      },
    },
  ),
)

export function useT() {
  const lang = usePrefs((s) => s.lang)
  return (key: MessageKey) => messages[lang][key]
}
