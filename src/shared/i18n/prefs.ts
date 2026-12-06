import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ModelId } from '../models'
import type { PlayerPosition, PanelState } from '../player/layout'
import type { Mode, Palette } from '../theme'
import type { Edition } from '../types'
import { LANGS, messages, type Lang, type MessageKey } from './messages'

/** The first language of the system that the app speaks; English otherwise. */
export function systemLanguage(): Lang {
  const wanted = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const language of wanted) {
    const known = LANGS.find((l) => language.toLowerCase().startsWith(l))
    if (known) return known
  }
  return 'en'
}

/** `auto` shows only icons on phones and icons with text on larger screens. */
export const DISPLAYS = ['auto', 'both', 'text', 'icons'] as const
export type BeepSound = 'off' | 'beep' | 'soft' | 'sharp' | 'bell' | 'click'
export type Display = (typeof DISPLAYS)[number]

export const TICKER_SPEEDS = ['slow', 'normal', 'fast'] as const
export type TickerSpeed = (typeof TICKER_SPEEDS)[number]

interface Prefs {
  /** Moving headlines under the player. */
  /** Seconds the sentence waits around each beep that marks a word in practice. */
  beepPause: number
  /** The sound that marks a word in practice, and in the sound kept for it; 'off' takes it away. */
  beepSound: BeepSound
  /** Whether practice shows a GIF of the word, when a Giphy key is at hand. */
  giphy: boolean
  /** Sound and spoken praise when an answer is checked. */
  feedback: boolean
  /** The language of the spoken praise: that of the word asked, that of the app, or none. */
  voice: 'word' | 'app' | 'off'
  /** The icon that plays the sound of the word alone, after the word in the table and on the cards. */
  wordSound: boolean
  /** The audio to learn from: which way the words go, the wait before the meaning, and where each sound comes from. */
  learnDirection: 'forward' | 'reverse' | 'both'
  learnGap: number
  learnSource: 'original' | 'voice' | 'both'
  /** Spoken by the voices of the browser, or by the language model. Only the second can be kept in an MP3. */
  ttsEngine: 'browser' | 'llm'
  /** The voice of the browser chosen for each language, by its name. */
  ttsVoices: Record<string, string>
  /** The voice of the language model. */
  llmVoice: string
  /** The owl that now and then shows a word of encouragement. */
  owl: boolean
  ticker: boolean
  tickerSpeed: TickerSpeed
  lang: Lang
  /** False while the app follows the language of the system. */
  langChosen: boolean
  model: ModelId
  display: Display
  playerPosition: PlayerPosition
  playerPanel: PanelState
  /** The player is shown on the playing card instead of apart, while that card is on screen. */
  playerInCard: boolean
  /** Width of a side player and height of a top or bottom one, once the person moved the line. */
  playerSizes: { w?: number; h?: number }
  /** Language of the sources shown; empty for all of them. */
  edition: Edition | ''
  /** The header menu wraps over several lines; folded, it is one sliding line. */
  menuExpanded: boolean
  /** Sections with nothing in the chosen language stay in the menu. */
  showEmpty: boolean
  /** The transcript scrolls by itself to the line being written or heard. */
  followTranscript: boolean
  /** Play again when the sound stops without anybody asking. */
  keepPlaying: boolean
  /** The transcript may use the graphics processor. */
  gpu: boolean
  /** Longest recording of a broadcast saved with its transcript. */
  recordMinutes: number
  /** Whether the sound is held back while being transcribed, so that its text arrives in time. */
  syncText: boolean
  /** Language the transcript is translated into; empty for none. */
  translateTo: string
  /** The screen stays on while something sounds. */
  keepScreen: boolean
  /** A drawing keeps company during waits. */
  waitArt: boolean
  /** Size of the letters of transcripts and subtitles. */
  textZoom: number
  /** Whether the settings around a transcript are on screen. */
  transcriptSettings: boolean
  /** Voices are told apart and a change of voice written as dialogue. */
  speakers: boolean
  /** The text of a transcript is folded away; what is being written goes on. */
  transcriptHidden: boolean
  /** Name of the GitHub repository that holds the data of the app, when only a user is given. */
  dataRepo: string
  /** The delay that was last enough on this device, in seconds. */
  syncDelay: number
  setPlayerPosition: (playerPosition: PlayerPosition) => void
  setDisplay: (display: Display) => void
  palette: Palette
  mode: Mode
  setTheme: (theme: { palette?: Palette; mode?: Mode }) => void
  setLang: (lang: Lang) => void
  setModel: (model: ModelId) => void
}

/** iPads and iPhones put the screen out soon and then stop a web app; iPads call themselves Macs with a touch screen. */
const isTouchApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({ lang: systemLanguage(), langChosen: false, model: 'base', display: 'auto', playerPosition: 'right', playerPanel: 'normal', playerInCard: false, playerSizes: {}, edition: 'de', menuExpanded: true, showEmpty: false, followTranscript: true, keepPlaying: true, gpu: true, recordMinutes: 60, syncText: true, syncDelay: 10, waitArt: true, translateTo: '', keepScreen: isTouchApple(), textZoom: 1, transcriptSettings: true, speakers: true, transcriptHidden: false, dataRepo: 'radio-tv-streaming-data', beepPause: 0.5, beepSound: 'beep', giphy: false, feedback: true, voice: 'word', wordSound: true, learnDirection: 'forward', learnGap: 1.5, learnSource: 'original', ttsEngine: 'browser', ttsVoices: {}, llmVoice: 'alloy', owl: true, ticker: true, tickerSpeed: 'normal', setPlayerPosition: (playerPosition) => set({ playerPosition }), setDisplay: (display) => set({ display }), palette: 'grape', mode: 'system', setTheme: (theme) => set(theme), setLang: (lang) => set({ lang, langChosen: true }), setModel: (model) => set({ model }) }),
    {
      name: 'rg-prefs',
      version: 4,
      // Former defaults move to the current ones; anything the user chose differently stays.
      migrate: (stored, version) => {
        const prefs = { ...(stored as Prefs) }
        if (version < 1 && prefs.display === 'both') prefs.display = 'auto'
        if (version < 2 && prefs.palette === 'ocean') prefs.palette = 'grape'
        // Earlier versions stored the detected language too: only a different one was surely chosen.
        if (version < 3) prefs.langChosen = !!prefs.lang && prefs.lang !== systemLanguage()
        return prefs
      },
      merge: (stored, current) => {
        const prefs = { ...current, ...(stored as Partial<Prefs>) }
        return prefs.langChosen ? prefs : { ...prefs, lang: systemLanguage() }
      },
    },
  ),
)

export function useT() {
  const lang = usePrefs((s) => s.lang)
  return (key: MessageKey) => messages[lang][key]
}
