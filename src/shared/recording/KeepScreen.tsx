import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { useAwake } from './wake'

/** A tablet that puts its screen out soon stops a web app: while something sounds the screen stays on, if so chosen. */
export function KeepScreen() {
  const wanted = usePrefs((s) => s.keepScreen)
  const sounding = usePlayer((s) => s.sounding)
  useAwake(wanted && sounding)
  return null
}
